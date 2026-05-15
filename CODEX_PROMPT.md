# Codex Prompt: Сборка Safari-расширения Controls for Instagram

Скопируй этот блок целиком и передай Codex:

---

Ты работаешь в репозитории `ig-safari-extension`. Это Safari Web Extension, который добавляет прогресс-бар, громкость и скорость к видео в Instagram.

Твоя задача — собрать расширение для Safari на этом Mac.

## Шаги

1. Проверь что Xcode установлен: `xcode-select -p`. Если нет — скажи мне установить.

2. Проверь что `xcrun safari-web-extension-converter` доступен. Если нет — возможно нужно переключить xcode-select: `sudo xcode-select -s /Applications/Xcode.app/Contents/Developer`.

3. Сконвертируй web-расширение в Xcode проект:
   ```
   xcrun safari-web-extension-converter --macos-only .
   ```
   (или без `--macos-only` если нужна и iOS версия)

4. Открой сгенерированный `.xcodeproj` в Xcode:
   ```
   open *.xcodeproj
   ```

5. Если конвертер ругается на что-то в манифесте — поправь `manifest.json`. Основные моменты:
   - Safari поддерживает manifest v3
   - `host_permissions` должно быть массивом
   - `content_scripts.matches` должен быть массивом
   - Иконки должны быть PNG 48, 96, 128 (уже есть в `icons/`)

6. После успешной конвертации — объясни мне как включить расширение:
   - Safari → Preferences → Extensions → включить
   - Для разработки: Safari → Develop → Allow Unsigned Extensions (если меню Develop нет — Preferences → Advanced → Show Develop menu)

7. Если возникнут ошибки при конвертации или сборке — прочитай `AGENTS.md` (уже в репозитории) для понимания архитектуры и самостоятельно исправь проблемы.

## Что НЕ делать
- НЕ добавлять npm-зависимости (расширение на ванильном JS)
- НЕ менять логику content.js без необходимости
- НЕ переписывать на Swift/React если конвертер сам не требует

## Файлы проекта (для контекста)
- `manifest.json` — Safari Web Extension manifest v3
- `content.js` — основной content script, инжектит контролы в видео Instagram
- `style.css` — стили контролов
- `popup.html` / `popup.js` — попап расширения
- `icons/` — PNG иконки 48/96/128
- `AGENTS.md` — полная документация архитектуры

## После сборки
Скажи мне:
1. Получилось ли собрать
2. Где лежит собранное расширение
3. Как его активировать в Safari
4. Какие были проблемы (если были)
