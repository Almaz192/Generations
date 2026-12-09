# GPU heat guard for Remotion renders (owner's friend, 2026-12-10: "make sure my graphics card doesn't overheat and make noise").
# Every few seconds reads the GPU temperature (nvidia-smi). At >= $Hot °C it pauses (suspends) every Remotion render process
# (headless Chrome + the remotion node CLI) of all channels; at <= $Cool °C it resumes them. Changes no system settings.
# Log: $STUDIO_TMP\gpu_guard.log (or the folder of this script). Stops after $Hours or when the file gpu_guard.stop appears
# next to the log.
#   powershell -NoProfile -ExecutionPolicy Bypass -File tools\gpu_guard.ps1 [-Hot 75] [-Cool 68] [-Hours 10]
param([int]$Hot = 75, [int]$Cool = 68, [double]$Hours = 10, [int]$Every = 5)

Add-Type -Namespace G -Name Nt -MemberDefinition @'
[DllImport("ntdll.dll")] public static extern int NtSuspendProcess(System.IntPtr h);
[DllImport("ntdll.dll")] public static extern int NtResumeProcess(System.IntPtr h);
'@

$root = Split-Path -Parent (Split-Path -Parent $PSCommandPath)            # <ROOT>\Generations
$tmp = Join-Path (Split-Path -Parent $root) "remotion-tmp"
if (-not (Test-Path $tmp)) { $tmp = Split-Path -Parent $PSCommandPath }
$log = Join-Path $tmp "gpu_guard.log"
$stop = Join-Path $tmp "gpu_guard.stop"
if (Test-Path $stop) { Remove-Item $stop -Force }

function Write-Log($m) { $l = "{0}  {1}" -f (Get-Date -Format "HH:mm:ss"), $m; Add-Content -Path $log -Value $l; Write-Output $l }
function Get-RenderProcs {
  Get-CimInstance Win32_Process | Where-Object {
    ($_.Name -eq "chrome-headless-shell.exe") -or ($_.Name -eq "node.exe" -and $_.CommandLine -match "remotion")
  }
}
$held = @{}                                         # pid -> handle of every process we suspended (suspend each only once)
function Suspend-Renders {
  foreach ($p in Get-RenderProcs) {
    if ($held.ContainsKey($p.ProcessId)) { continue }
    try { $pr = Get-Process -Id $p.ProcessId -ErrorAction Stop; [void][G.Nt]::NtSuspendProcess($pr.Handle); $held[$p.ProcessId] = $pr } catch {}
  }
  return $held.Count
}
function Resume-Renders {
  $n = 0
  foreach ($k in @($held.Keys)) { try { [void][G.Nt]::NtResumeProcess($held[$k].Handle); $n++ } catch {}; $held.Remove($k) }
  return $n
}

$paused = $false
$end = (Get-Date).AddHours($Hours)
$maxT = 0
Write-Log "guard on: pause at $Hot C, resume at $Cool C, check every $Every s, until $($end.ToString('HH:mm'))"
try {
  while ((Get-Date) -lt $end -and -not (Test-Path $stop)) {
    $q = (& nvidia-smi --query-gpu=temperature.gpu,utilization.gpu,fan.speed --format=csv,noheader,nounits) -split ","
    $t = [double]$q[0]; $u = $q[1].Trim(); $f = $q[2].Trim()
    if ($t -ge $maxT + 2) { $maxT = $t; Write-Log "new max GPU temp $t C (load $u %, fan $f %)" }
    if (-not $paused -and $t -ge $Hot) {
      $n = Suspend-Renders; $paused = $true
      Write-Log "HOT $t C -> paused $n render processes"
    } elseif ($paused) {
      [void](Suspend-Renders)                      # renders started while paused are paused too
      if ($t -le $Cool) { $n = Resume-Renders; $paused = $false; Write-Log "cooled to $t C -> resumed $n render processes" }
    }
    Start-Sleep -Seconds $Every
  }
} finally {
  if ($paused) { [void](Resume-Renders) }
  Write-Log "guard off"
}
