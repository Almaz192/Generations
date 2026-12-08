# app/: проект Remotion + three.js

Установлен 2026-11-28 и проверен: `tsc` проходит, `remotion compositions` видит композиции, headless Chrome скачан.

| Пакет | Версия |
|---|---|
| remotion, @remotion/cli, @remotion/three | 4.0.290 |
| three / @types/three | 0.175.0 |
| @react-three/fiber | 9.1.2 |
| @react-three/postprocessing / postprocessing | 3.0.4 / 6.37.2 |
| react, react-dom | 19.1.0 |

- Команды (сначала окружение: `source ../tools/env.sh` или `. ..\tools\env.ps1`):
  - `npm run studio` — Remotion Studio в браузере (там же кнопка Render);
  - `npm run compositions` — список композиций;
  - `npm run typecheck` — проверка типов.
- `remotion.config.ts`: рендер WebGL на видеокарте (`angle`), кадры в JPEG.
- `src/Root.tsx`: реестр композиций. `SetupCheck` — пустая заглушка для проверки установки; удалить, когда появится первый ролик.
- Код движка берётся из `../reference/claude-animated-shorts/templates/bridge/` (что менять — `../docs/SCENE_PLAN.md` §7).
- После копирования папки сделать `npm install`: `node_modules` не переносится.
