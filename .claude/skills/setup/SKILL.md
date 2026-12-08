---
name: setup
description: Первая установка видео-студии (Generations + What If + Glitch History) на новом компьютере Windows. Загружай ПЕРВЫМ делом, если в папке Generations нет файла .studio-ready или рядом нет папок WhatIf и GlitchHistory, а также когда человек просит «установи», «настрой студию», «перенеси на другой компьютер», «проверь установку».
---

# Установка студии на новом компьютере

Общайся по-русски, просто и коротко: человек может не быть программистом. Каждый шаг: сначала проверь, потом
скажи, что сделано, и что (если нужно) он должен сделать руками. Ничего не скачивай без его «да» (называй файл,
источник и размер). Пароли, токены и коды подтверждения человек вводит сам — ты их не вводишь и не печатаешь.

## Соглашение о путях
- Три папки-канала лежат **рядом** в одной папке `<ROOT>`: `<ROOT>/Generations` (хаб: менеджер, общие `tools/`,
  скиллы), `<ROOT>/WhatIf`, `<ROOT>/GlitchHistory`. Временная папка рендеров — `<ROOT>/remotion-tmp`.
  У владельца `<ROOT>` = `G:\`.
- Скрипты вычисляют пути сами от своего расположения; `source tools/env.sh` (Git Bash) или `. .\tools\env.ps1`
  (PowerShell) в Generations дают `STUDIO_ROOT`, `STUDIO_TMP` (= `REMOTION_TMP`/`TEMP`/`TMP`), ffmpeg в `PATH` и
  `BLENDER`, если он есть. Каналы WhatIf и GlitchHistory подключают это окружение из `../Generations`.
- Признак готовой установки — файл `<ROOT>/Generations/.studio-ready` (в `.gitignore`, у каждого компьютера свой).

## Шаги
Команды — в Git Bash (инструмент Bash), из папки Generations. `GEN` ниже — эта папка, `ROOT` — её родитель.

### 1. Где хранить проект
- Покажи текущую папку Generations и её родителя: `cd "$GEN/.." && pwd -W`. По умолчанию `<ROOT>` = этот
  родитель — спроси, подходит ли.
- Проверь свободное место на диске `<ROOT>` (`df -h "$ROOT"`): нужно **~30 ГБ** (три репозитория с историей
  ~10 ГБ, `node_modules` ~2 ГБ, модель распознавания ~1 ГБ, каждый бандл Remotion ~1.3 ГБ во временной папке).
- Если Generations лежит неудачно (мало места на C:, внутри OneDrive/«Документов» с синхронизацией, на рабочем
  столе, путь очень длинный): объясни, как перенести — закрыть Claude, переместить папку `Generations` целиком
  в новое место (например, `D:\Studio\Generations`), снова открыть в Claude именно её и написать что угодно —
  установка продолжится. Ничего не переноси сам без его «да».
- Если в `<ROOT>` уже есть посторонняя папка с именем `WhatIf` или `GlitchHistory` (не наш репозиторий) —
  остановись и спроси.

### 2. Программы
Проверь версии и подскажи, что поставить (команды `winget` человек может запустить сам в PowerShell; ставить
программы — только с его «да»):

| Нужно | Проверка | Если нет |
|---|---|---|
| Git for Windows (с Git Bash) | `git --version` | `winget install --id Git.Git -e` или https://git-scm.com/download/win |
| Node.js **LTS** (22.x, у владельца 22.17) + npm | `node --version`, `npm --version` | `winget install --id OpenJS.NodeJS.LTS -e` или https://nodejs.org (кнопка LTS) |
| Python **3.11** (звук, QA, распознавание речи) | `python --version`, `python -c "import numpy, scipy, PIL"` | `winget install --id Python.Python.3.11 -e` или https://www.python.org/downloads/ ; потом `python -m pip install numpy scipy pillow` |
| Blender 5.x — **необязательно** (уникальные 3D-модели) | `source tools/env.sh; echo "$BLENDER"` | https://www.blender.org/download/ или Steam; путь найдётся сам, иначе задать `BLENDER` |

После установки программ Claude обычно нужно перезапустить, чтобы обновился `PATH`.
Включи длинные пути для git: `git config --global core.longpaths true`.

### 3. Репозитории каналов
- Репозитории публичные (GitHub владельца): клонирование без входа. Но студия — **общая память** (docs/SYNC.md):
  чаты отправляют свои решения и правки обратно. Для этого человек: принимает приглашение владельца в соавторы
  всех трёх репозиториев (https://github.com/notifications), задаёт имя и скрытую почту GitHub
  (`git config --global user.name/user.email`, почта из GitHub → Settings → Emails), а при первом push входит в
  GitHub в окне браузера сам. Проверка: `git -C "$GEN" push --dry-run` без ошибки доступа.
- Создай локальные файлы из шаблонов, если их нет: `docs/LOCKS.md` ← `docs/LOCKS.template.md`,
  `docs/OPEN_ITEMS.md` ← `docs/OPEN_ITEMS.template.md` (они не в git — у каждого компьютера свои).
- Адреса бери от адреса самого Generations: `git -C "$GEN" remote get-url origin` → замени `Generations` на
  `WhatIf` и `GlitchHistory`.
- Клонируй рядом, если папок ещё нет:
  `cd "$ROOT" && git -c core.longpaths=true clone <url-WhatIf> WhatIf` и так же `GlitchHistory`.
  Если папка уже есть и это наш репозиторий — `git -C <папка> pull --ff-only`.
- Если Generations был скачан архивом, а не через git, — предложи переклонировать его так же (иначе не будет
  обновлений).

### 4. Зависимости Node
В каждом проекте (по очереди, это долго — запускай в фоне и жди):
- `cd "$ROOT/Generations/app" && npm ci`
- `cd "$ROOT/Generations/characters" && npm ci` (листы персонажей)
- `cd "$ROOT/WhatIf/app" && npm ci`
- `cd "$ROOT/GlitchHistory/app" && npm ci`
Если `npm ci` падает из-за lock-файла — `npm install` (lock-файл потом не коммить без владельца).
Проверка: `npx tsc --noEmit` в каждом `app/` — без ошибок.

### 5. ffmpeg / ffprobe → `Generations/tools/bin`
Бинарники не в git. Скажи человеку и спроси разрешение:
- Файл: `ffmpeg-6.0-essentials_build.zip` (~85 МБ) — та же версия 6.0, что у владельца. Источник: сборки
  gyan.dev, на которые ведёт официальный сайт https://ffmpeg.org/download.html (раздел Windows) —
  https://github.com/GyanD/codexffmpeg/releases/download/6.0/ffmpeg-6.0-essentials_build.zip
- После «да»: скачать в отдельную новую временную папку (`$STUDIO_TMP/setup-ffmpeg/`), распаковать
  (`unzip` или `powershell Expand-Archive`), скопировать только `bin/ffmpeg.exe` и `bin/ffprobe.exe` в
  `Generations/tools/bin/`, временную папку удалить.
- Проверка: `source tools/env.sh && ffmpeg -version | head -1` → `ffmpeg version 6.0-essentials_build-www.gyan.dev`.

### 6. Распознавание речи (тайминги слов) → `Generations/tools/asr`
`tools/asr/align.py` (в git) — faster-whisper на CPU; `venv/` и `models/` не в git (~0.9 ГБ). Спроси разрешение
(пакеты с PyPI ~300 МБ, модель с Hugging Face ~150–500 МБ), затем:
- `python -m venv tools/asr/venv` (нужен Python 3.11; если `python` другой версии — `py -3.11 -m venv ...`)
- `tools/asr/venv/Scripts/python -m pip install -r tools/asr/requirements.txt`
- модель — туда же, откуда её брал владелец (Hugging Face, `Systran/faster-whisper-base.en`, она по умолчанию;
  `small.en` — только если понадобится `--model small.en`):
  `tools/asr/venv/Scripts/python -c "from faster_whisper import WhisperModel; WhisperModel('base.en', device='cpu', compute_type='int8', download_root='tools/asr/models')"`
- Проверка: `tools/asr/venv/Scripts/python tools/asr/align.py -h` без ошибок.

### 7. Временная папка
`source tools/env.sh` создаёт `<ROOT>/remotion-tmp` сам. Проверь: `echo "$STUDIO_TMP" && ls -d "$STUDIO_TMP"`.

### 8. Голос: ElevenLabs в Claude
- Проверь, есть ли у этой сессии инструменты ElevenLabs (поиском инструментов: `elevenlabs`, `generate_speech`,
  `list_voices`). Вызови безобидный `list_voices`/проверку баланса, если они есть.
- Аккаунт Claude общий (владельца), ElevenLabs в нём обычно уже подключён. Если инструментов нет: Настройки →
  Connectors (Коннекторы) → ElevenLabs → Connect. Ключи/токены в чат не присылать.
- Если генерация падает из‑за кредитов (quota / insufficient credits): объясни человеку смену аккаунта по разделу
  README «Кончились кредиты ElevenLabs» (Disconnect → Connect другим аккаунтом → добавить голоса каналов из Voice
  Library), дождись «сменил» и найди голоса заново через `list_voices` по имени. Повторно генерацию не запускай,
  пока аккаунт не сменён.
- Голоса каналов (Generations — Dan, What If — Mike Mills, Glitch History — свой; id в `DECISIONS.md` каналов)
  человек добавляет в свою библиотеку голосов ElevenLabs (Voice Library → Add), если их там нет.

### 9. Документы владельца
Claude Docs «Сценарный гайд — все каналы» и «Titles & descriptions — all channels» лежат в общем аккаунте Claude —
доступ уже есть, ничего делать не нужно.

### 10. Пробный стоп-кадр в каждом канале
Половинный размер, во временную папку (не полный рендер). Первый запуск Remotion скачает Chrome Headless Shell
(~100 МБ) — предупреди. Последовательно, в фоне:
```bash
cd "$ROOT/Generations"   && bash app/scripts/stills.sh Gen06 "$STUDIO_TMP/setup-check/gen" 120
cd "$ROOT/WhatIf"        && bash app/scripts/stills.sh WiTen "$STUDIO_TMP/setup-check/whatif" 120
cd "$ROOT/GlitchHistory" && bash app/scripts/stills.sh Gh04 "$STUDIO_TMP/setup-check/gh" 120
```
(после `source tools/env.sh`, чтобы был `$STUDIO_TMP`). Проверь, что PNG созданы (`ls -la`), открой один и
посмотри, что это нормальный кадр, а не чёрный экран. Если чёрный/ошибка WebGL — обновить драйвер видеокарты;
`remotion.config.ts` не менять без владельца.

### 11. Готово
Запиши `<ROOT>/Generations/.studio-ready` (он в `.gitignore`):
```
installed=<дата>
root=<ROOT>
node=<версия> python=<версия> ffmpeg=6.0 asr=base.en
elevenlabs=<подключён/нет>
```
Скажи человеку одной-двумя строками, что готово и что осталось сделать руками (ElevenLabs, доступ к докам).
Дальше этот же чат — менеджер (скилл `manager`): «Пришлите идею, сценарий или напишите „статус“».
Как работать — `docs/HOW_TO_WORK.md`.

## Повторная проверка
«Проверь установку» — пройди шаги 2–10 только проверками (без скачиваний и установок), перечисли, что не так.
