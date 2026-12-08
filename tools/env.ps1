# Generations: окружение пайплайна для PowerShell.  Запуск:  . .\tools\env.ps1
# Соглашение о путях: три папки-канала лежат рядом в одной папке <ROOT> (<ROOT>\Generations, <ROOT>\WhatIf,
# <ROOT>\GlitchHistory), временная папка Remotion — <ROOT>\remotion-tmp. <ROOT> вычисляется из расположения этого
# файла (у владельца это диск G:). Переопределить можно, задав $env:STUDIO_ROOT / $env:STUDIO_TMP до запуска.
# - ffmpeg/ffprobe из tools\bin (их вызывают short_qa.py, mix.py и др. по имени)
# - временная папка Remotion на большом диске (бандлы копируют public\ на каждый рендер, на C: обычно мало места)
$root = Split-Path -Parent $PSScriptRoot
$env:PATH = "$root\tools\bin;" + $env:PATH
if (-not $env:STUDIO_ROOT) { $env:STUDIO_ROOT = Split-Path -Parent $root }
if (-not $env:STUDIO_TMP) { $env:STUDIO_TMP = Join-Path $env:STUDIO_ROOT "remotion-tmp" }
$tmp = $env:STUDIO_TMP
New-Item -ItemType Directory -Force $tmp | Out-Null
$env:REMOTION_TMP = $tmp; $env:TEMP = $tmp; $env:TMP = $tmp
# Blender (необязательно) — для моделирования уникальных ассетов скриптами:  & $env:BLENDER -b -P script.py
# Свой путь можно задать $env:BLENDER заранее; иначе ищем в обычных местах (у владельца — Steam на D:).
if (-not $env:BLENDER) {
  $cands = @("D:\SteamLibrary\steamapps\common\Blender\blender.exe",
             "C:\Program Files (x86)\Steam\steamapps\common\Blender\blender.exe") +
           @(Get-ChildItem "C:\Program Files\Blender Foundation\*\blender.exe" -ErrorAction SilentlyContinue | ForEach-Object { $_.FullName })
  foreach ($b in $cands) { if ($b -and (Test-Path $b)) { $env:BLENDER = $b; break } }
}
