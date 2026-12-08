# Generations: окружение пайплайна для Git Bash.  Запуск:  source tools/env.sh
# Соглашение о путях: три папки-канала лежат рядом в одной папке <ROOT> (<ROOT>/Generations, <ROOT>/WhatIf,
# <ROOT>/GlitchHistory), временная папка Remotion — <ROOT>/remotion-tmp. <ROOT> вычисляется из расположения этого
# файла (у владельца это диск G:). Переопределить можно, задав STUDIO_ROOT / STUDIO_TMP до запуска.
# - ffmpeg/ffprobe из tools/bin (их вызывают short_qa.py, mix.py и др. по имени)
# - временная папка Remotion на большом диске (бандлы копируют public/ на каждый рендер, на C: обычно мало места)
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
export PATH="$ROOT/tools/bin:$PATH"
_studio_win() { (cd "$1" && { pwd -W 2>/dev/null || pwd; }); }   # путь в виде G:/... (понятен и node, и python)
# STUDIO_ROOT — без завершающего слэша (у владельца "G:"), склеивать как "$STUDIO_ROOT/WhatIf"
STUDIO_ROOT="${STUDIO_ROOT:-$(_studio_win "$ROOT/..")}"; STUDIO_ROOT="${STUDIO_ROOT//\\//}"; export STUDIO_ROOT="${STUDIO_ROOT%/}"
STUDIO_TMP="${STUDIO_TMP:-$STUDIO_ROOT/remotion-tmp}"; export STUDIO_TMP="${STUDIO_TMP//\\//}"
export REMOTION_TMP="$STUDIO_TMP" TEMP="$STUDIO_TMP" TMP="$STUDIO_TMP"
mkdir -p "$REMOTION_TMP"
unset -f _studio_win
# Blender (необязательно) — для моделирования уникальных ассетов скриптами:  "$BLENDER" -b -P script.py
# Свой путь можно задать переменной BLENDER заранее; иначе ищем в обычных местах (у владельца — Steam на D:).
if [ -z "$BLENDER" ]; then
  for _b in "D:/SteamLibrary/steamapps/common/Blender/blender.exe" "C:/Program Files (x86)/Steam/steamapps/common/Blender/blender.exe" "C:/Program Files/Blender Foundation"/*/blender.exe; do
    if [ -f "$_b" ]; then export BLENDER="$_b"; break; fi
  done
  if [ -z "$BLENDER" ] && command -v blender >/dev/null 2>&1; then export BLENDER="$(command -v blender)"; fi
  unset _b
fi
