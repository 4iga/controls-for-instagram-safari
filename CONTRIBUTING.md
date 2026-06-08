# Contributing

Thanks for helping improve Controls for Instagram for Safari.

## Development Setup

This project has no npm dependencies and no JavaScript build step. Edit the source files directly:

- `content.js`
- `style.css`
- `popup.html`
- `popup.js`
- `manifest.json`

To test in Safari, convert the WebExtension source into an Xcode project:

```bash
mkdir -p build-safari
cd build-safari
xcrun safari-web-extension-converter --macos-only --no-open ..
```

Then open the generated `.xcodeproj`, build/run the app, and enable the extension in Safari settings.

## Before Opening a Pull Request

Please check:

- The extension still loads on `https://www.instagram.com/*`.
- Feed, Reels, and Stories videos still receive controls.
- Scrubbing, volume, mute, speed, fullscreen, and Picture in Picture still work.
- `node --check content.js` passes.
- `node --check popup.js` passes.
- Generated Xcode files are not committed.

## Pull Requests

Keep pull requests focused. A good PR usually includes:

- A short description of the bug or feature
- Screenshots or screen recordings for UI changes
- Manual test notes

## Legal Notes

By contributing, you agree that your contribution may be distributed under the MIT License used by this repository.
