# Controls for Instagram — Safari Extension

Добавляет прогресс-бар, контроль громкости и скорости воспроизведения к видео в Instagram (Reels, Stories, лента).

## Возможности

- Прогресс-бар с перемоткой (клик/тач)
- Громкость: ползунок + mute (кнопка M)
- Скорость: 0.5× / 0.75× / 1× / 1.25× / 1.5× / 2×
- Защита от клика: видео не уводит в пост при паузе
- Авто-определение активного Reels (на остальные накладывается mute)
- Клавиатурные сокращения:
  - ← → перемотка 5с
  - Shift + ← → перемотка 10с
  - Space пауза/плей
  - ↑ ↓ громкость
  - M mute

## Сборка для Safari

### Способ 1: Через Xcode (рекомендуемый)

```bash
# Установить конвертер (один раз)
xcode-select --install
sudo xcode-select -s /Applications/Xcode.app

# Сконвертировать web-расширение в проект Xcode
xcrun safari-web-extension-converter /путь/к/ig-safari-extension

# Открыть сгенерированный проект в Xcode
open Controls-for-Instagram.xcodeproj
```

В Xcode:
1. Выбрать target "Controls for Instagram (macOS)" или "(iOS)"
2. Нажать Build (⌘B)
3. В Safari: Develop → Allow Unsigned Extensions
4. Safari → Preferences → Extensions → включить

### Способ 2: Ручная сборка

1. Открыть Xcode → New Project → Safari Extension App
2. Выбрать язык Swift, назвать "Controls for Instagram"
3. Заменить содержимое папки `Resources/` файлами из этого репозитория
4. Build и Run

### Способ 3: Быстрая загрузка (для разработки)

1. В Safari включить Develop menu: Preferences → Advanced → "Show Develop menu"
2. Develop → Allow Unsigned Extensions
3. Preferences → Extensions → включить расширение
4. Для перезагрузки: просто перезапустить Safari

## Структура

```
ig-safari-extension/
├── manifest.json    # Safari Web Extension manifest (v3)
├── content.js       # Основной content script (vanilla JS)
├── style.css        # Стили контролов
├── popup.html       # Всплывающее окно расширения
├── popup.js         # Логика попапа
├── icons/           # Иконки (48, 96, 128)
└── README.md
```

## Отличия от Chrome-версии

Оригинальное расширение использует React + Plasmo framework.
Эта версия — чистый ванильный JS без зависимостей:
- Не требует Node.js, npm, сборщиков
- Работает напрямую как Safari Web Extension
- Автоматически адаптируется под Reels / Stories / ленту
- Убирает индикаторы громкости самого Instagram
