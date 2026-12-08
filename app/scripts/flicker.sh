#!/usr/bin/env bash
# Flicker check (2026-12-06): for each frame, render 4 stills with the CAMERA moved by sub-frame steps (inputProps
# post.camSub, Stage.tsx) while the scene stays on that frame, then score what changes non-monotonically
# (z-fighting, ink lines popping, texture sparkle). Smooth motion scores ~0. One heat sheet per frame.
# usage: scripts/flicker.sh <CompId> <out-prefix> <step> <frame> [frame ...]
#   step = fraction of a frame per sub-step, aim for ~0.5 px of motion (slow glide 0.25, fast pan 0.02-0.1)
#   e.g. scripts/flicker.sh Gen06 ../videos/06-santa/stills/fx_g06 0.25 150 380   (paths relative to app/)
#   NOINK=1: render with the ink pass off as well (what remains then is z-fighting / texture shimmer). Known: with the
#   ink pass off, character cards can render as black boxes (pre-existing; judge only the world in those heats).
# Bundles once into $STUDIO_TMP/<CompId>-flick-bundle (<ROOT>/remotion-tmp, see tools/env.sh) (NOBUNDLE=1 reuses it).
set -e
cd "$(dirname "$0")/.."
source ../tools/env.sh
comp=$1; pre=$2; step=$3; shift 3
B="$STUDIO_TMP/$comp-flick-bundle"
[ -n "$NOBUNDLE" ] || npx remotion bundle src/index.ts --out-dir $B --log=error >/dev/null
for f in "$@"; do
  for v in on ${NOINK:+off}; do
    d="$STUDIO_TMP/$comp-flick/$f-$v"; mkdir -p $d
    extra=""; [ $v = off ] && extra=',"ink":false'
    i=0
    for k in 0 1 2 3; do
      sub=$(python -c "print($k*$step)")
      npx remotion still $B $comp $d/element-$k.png --frame=$f --props="{\"text\":false,\"post\":{\"camSub\":$sub$extra}}" --log=error >/dev/null
    done
    python scripts/flicker.py $d ${pre}_${f}_ink$v
  done
done
