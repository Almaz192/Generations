"""Find render glitches the general QA misses: a broken FIRST frame of a shot (a set or model missing for one frame,
seen in video 02 at frame 36: Remotion caught the frame before the new scene was ready) and isolated one-frame outliers.

  python tools/qa/cut_glitch.py video.mp4
Prints the suspicious frames; look at them (planned flashes/stamps also show up as outliers) and re-render the broken
ones with `remotion render … --sequence --frames=N-N`, then splice (see SKILL.md).
"""
import subprocess, sys
import numpy as np

W, H = 90, 160
def main(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-vf", f"scale={W}:{H}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                         capture_output=True, check=True).stdout
    v = np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3).astype(np.float32)
    n = len(v); d = np.abs(v[1:] - v[:-1]).mean(axis=(1, 2, 3))          # d[i] = diff(i, i+1)
    cuts = [k for k in range(1, n - 2) if d[k - 1] > 25]
    first = [k for k in cuts if d[k] > 12 and d[k] > 3 * max(d[k + 1], 1.0)]
    iso = [k for k in range(1, n - 1) if d[k - 1] > 12 and d[k] > 12 and np.abs(v[k + 1] - v[k - 1]).mean() < 0.5 * min(d[k - 1], d[k])]
    print(f"{n} frames, {len(cuts)} cuts")
    print("broken first frame of a shot?", first)
    print("isolated one-frame outliers (flashes/stamps are normal):", iso)

if __name__ == "__main__":
    main(sys.argv[1])
