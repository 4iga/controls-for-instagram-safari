# Controls for Instagram - Safari Extension

Safari Web Extension that adds practical HTML5 video controls to Instagram videos: Reels, Stories, and feed posts.

This project is a Safari fork/adaptation of the Chrome extension [Controls for Instagram Videos](https://chromewebstore.google.com/detail/controls-for-instagram-vi/eigfbedabacomcacemdnkelnlhgbiacn). It is not affiliated with Instagram, Meta, Safari, Apple, or the original Chrome extension author.

## Screenshots

| Popup settings | Feed controls |
| --- | --- |
| ![Popup settings](docs/screenshots/popup-settings.png) | ![Feed speed menu](docs/screenshots/feed-speed-menu.png) |

| Stories controls | Picture in Picture |
| --- | --- |
| ![Stories speed menu](docs/screenshots/stories-speed-menu.png) | ![Picture in Picture](docs/screenshots/picture-in-picture.png) |

![Safari host app](docs/screenshots/host-app.png)

## Features

- Progress bar with click and drag seeking
- Play and pause button
- Volume slider and mute toggle
- Playback speed menu: 0.25x, 0.5x, 0.75x, 1x, 1.25x, 1.5x, 2x
- Fullscreen button
- Picture in Picture button
- Works on Instagram feed videos, Reels, and Stories
- Keeps the selected volume, mute state, and playback speed across videos
- Reduces conflicts with Instagram's own mute/audio overlays
- Blocks accidental click-through navigation around videos
- Keyboard shortcuts:
  - Left / Right: seek 5 seconds
  - Shift + Left / Right: seek 10 seconds
  - Space: play / pause
  - Up / Down: volume
  - M: mute

## Install for Development

Requirements:

- macOS
- Xcode installed
- Safari

Convert the WebExtension into an Xcode Safari Extension App:

```bash
xcrun safari-web-extension-converter /path/to/ig-safari-extension
```

Open the generated Xcode project:

```bash
open Controls-for-Instagram.xcodeproj
```

In Xcode:

1. Select the macOS app target.
2. Run or build the app.
3. Open Safari.
4. Enable `Develop -> Allow Unsigned Extensions`.
5. Open `Safari -> Settings -> Extensions`.
6. Enable `Controls for Instagram`.

Open [instagram.com](https://www.instagram.com/) and play a video.

## Quick Local Build

To keep generated files outside the source tree, build into a separate folder:

```bash
mkdir -p build-safari
cd build-safari
xcrun safari-web-extension-converter --macos-only --no-open ..
```

Generated Xcode projects and DerivedData are ignored by Git.

## Project Structure

```text
manifest.json    Safari Web Extension manifest v3
content.js       Main content script injected into instagram.com
style.css        Styles for injected controls
popup.html       Extension toolbar popup
popup.js         Popup settings logic
icons/           Extension icons
docs/            README screenshots and supporting docs
```

## No Build Step

The extension source is intentionally simple:

- Vanilla JavaScript
- No React
- No npm dependencies
- No bundler
- No generated code required for the WebExtension source

Xcode is only needed to package and run it as a Safari extension.

## Contributing

Issues and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

This Safari adaptation is released under the MIT License. See [LICENSE](LICENSE).

Please also read [NOTICE.md](NOTICE.md) for attribution and trademark notes.
