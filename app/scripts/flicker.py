"""Score 4 sub-frame camera steps (scripts/flicker.sh): non-monotone change per pixel = total variation minus net
change (0 for any smooth motion, high where something pops on and off). Writes <out>_heat.png (half size, the frame
dimmed + heat: red ~10, yellow ~40, white >= 60 levels) and prints: % pixels > 20 and > 40 levels.
usage: python flicker.py <dir with element-0..3.png> <out-prefix>"""
import sys, numpy as np
from PIL import Image
d, out = sys.argv[1], sys.argv[2]
g = [np.asarray(Image.open(f"{d}/element-{i}.png").convert("RGB")).astype(np.float32) for i in range(4)]
L = [x.mean(axis=2) for x in g]
tv = sum(np.abs(L[i + 1] - L[i]) for i in range(3)) - np.abs(L[3] - L[0])
h, w = tv.shape
hm = tv[: h // 2 * 2, : w // 2 * 2].reshape(h // 2, 2, w // 2, 2).max(axis=(1, 3))
x = np.clip(hm / 60.0, 0, 1)[..., None]
heat = np.concatenate([np.clip(x * 3, 0, 1), np.clip(x * 3 - 1, 0, 1), np.clip(x * 3 - 2, 0, 1)], axis=2) * 255
base = g[0][::2, ::2][: h // 2, : w // 2] * 0.35
Image.fromarray(np.maximum(base, heat).astype(np.uint8)).save(out + "_heat.png")
print(f"{out}: flicker >20: {100 * (tv > 20).mean():.2f}%  >40: {100 * (tv > 40).mean():.2f}%  (heat: {out}_heat.png)")
