#!/usr/bin/env bash
# Re-voice video 01 in one go. Everything (camera beats, animation, the ~110 SFX) is anchored to WORDS, so a new take
# with different intonation and pauses re-times the whole video by itself:
#   new take -> pauses tightened -> word timings -> SFX re-timed + mix -> video render -> final mp4 (+ phone copy)
# usage (Git Bash): tools/voice/revoice01.sh RAW.mp3 SCRIBE_WORDS.json [tempo=1.03]
#   RAW.mp3            the new ElevenLabs take
#   SCRIBE_WORDS.json  word timings of that take (ElevenLabs Scribe on the take, free; Claude fetches it)
set -e
cd "$(dirname "$0")/../.." && source tools/env.sh   # Generations root
V=videos/01-million/voice; O=videos/01-million/out
raw=$1; scribe=$2; tempo=${3:-1.03}; tag=$(date +%m%d-%H%M)
python tools/voice/tighten.py "$raw" $V/voice_tight.wav --db -45 --keep 0.28 --long 0.9:0.6 --long 1.5:1.0
ffmpeg -v error -y -i $V/voice_tight.wav -af atempo=$tempo -c:a pcm_s24le -ar 48000 $V/voice.wav
python tools/voice/words.py "$scribe" $V/words.json --cutmap $V/voice_tight.cutmap.json --tempo $tempo
cp $V/voice.wav app/public/audio/gen01/voice.wav
python tools/audio/mix01.py
cd app && npx tsc --noEmit
npx remotion bundle src/index.ts --out-dir "$STUDIO_TMP/Gen01-bundle" --log=error >/dev/null
npx remotion render "$STUDIO_TMP/Gen01-bundle" Gen01 ../$O/gen01_$tag.mp4 --codec=h264 --crf=20 --concurrency=3 --log=error
cd .. && ffmpeg -v error -y -i $O/gen01_$tag.mp4 -i videos/01-million/audio/mix.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 256k -shortest $O/gen01_${tag}_mix.mp4
ffmpeg -v error -y -i $O/gen01_${tag}_mix.mp4 -c:v libx264 -crf 27 -preset medium -c:a aac -b:a 160k $O/gen01_${tag}_phone.mp4
# deliverables: three separate files of the same length (the owner mixes them himself)
mkdir -p $O/stems && ffmpeg -v error -y -i $O/gen01_$tag.mp4 -c:v copy -an $O/stems/gen01_${tag}_video_noaudio.mp4
dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 $O/gen01_$tag.mp4)
cp videos/01-million/audio/sfx.wav $O/stems/gen01_${tag}_sfx.wav
ffmpeg -v error -y -i $V/voice.wav -af "apad=whole_dur=$dur" -c:a pcm_s24le -ar 48000 $O/stems/gen01_${tag}_voice.wav   # same length as the video
echo "done: stems in $O/stems (video_noaudio, sfx, voice) + preview $O/gen01_${tag}_mix.mp4"
