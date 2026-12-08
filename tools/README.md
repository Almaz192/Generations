# tools/

Общие инструменты всех трёх каналов. Пути: папки каналов лежат рядом в `<ROOT>` (`<ROOT>/Generations`,
`<ROOT>/WhatIf`, `<ROOT>/GlitchHistory`), у владельца `<ROOT>` = `G:\`. На новом компьютере всё ниже ставит скилл
`setup` (`.claude/skills/setup/SKILL.md`).

- `bin/ffmpeg.exe`, `bin/ffprobe.exe` — ffmpeg 6.0 «essentials» (сборка gyan.dev — её даёт официальный сайт
  ffmpeg.org для Windows; у владельца получена через npm-пакеты `ffmpeg-static@5.2.0` и `ffprobe-static@3.1.0`).
  **Не в git** (`*.exe`). Скрипты пайплайна вызывают `ffmpeg`/`ffprobe` по имени, поэтому сначала загрузите окружение:
  - Git Bash: `source tools/env.sh`
  - PowerShell: `. .\tools\env.ps1`
- Окружение также задаёт `STUDIO_ROOT` (= `<ROOT>`) и временную папку Remotion `STUDIO_TMP` = `<ROOT>/remotion-tmp`
  (её же получают `REMOTION_TMP`, `TEMP`, `TMP`). Обе можно переопределить, задав переменные до загрузки окружения.
- Blender 5.3 (необязательно): переменная `BLENDER` после загрузки окружения — ищется в Steam (у владельца на D:) и в
  `C:\Program Files\Blender Foundation\*`, либо задайте свой путь. Нужен для уникальных моделей: Python-скрипт строит
  модель и экспортирует GLB в `assets/custom/`.
- Python 3.11: numpy 2.3, scipy 1.17, Pillow (звук `tools/audio/*.py`, `reference/.../templates/audio/*.py`, QA).
- `asr/` — локальные тайминги слов (faster-whisper): `align.py` и `requirements.txt` в git; `asr/venv/` (Python 3.11,
  `faster-whisper==1.2.1`) и `asr/models/` (модели `Systran/faster-whisper-base.en` и `small.en` с Hugging Face,
  качаются сами при первом запуске `align.py`) — **не в git**, ~0.9 ГБ.
