# AGENTS.md — Controls for Instagram (Safari Extension)

## What this is

A Safari Web Extension that adds native HTML5 video controls (progress bar, volume, speed)
to Instagram videos — Reels, Stories, and feed.

Vanilla JavaScript. No React, no npm, no build step. Works directly as a Safari Web Extension.

## Architecture

```
manifest.json    — Safari Web Extension manifest v3
content.js       — Main content script injected into instagram.com
style.css        — Minimal styles for injected controls
popup.html       — Extension toolbar popup (settings UI)
popup.js         — Popup logic (reads/writes localStorage)
icons/           — PNG icons at 48, 96, 128px
```

## How it works

`content.js` runs on `https://www.instagram.com/*` and:
1. Polls for `<video>` elements (setInterval 500ms + MutationObserver)
2. Detects route: Reels (`/reels/`), Stories (`/stories/`), Feed (default)
3. For Reels: scores videos by viewport visibility, only injects controls into the active one,
   mutes the rest
4. Injects a control bar into each eligible video's parent container:
   - Horizontal progress bar with click/drag scrubbing
   - Play/pause button
   - Volume slider + mute toggle
   - Speed selector (0.5× – 2×)
5. Blocks click-to-post redirects (prevents `a` links around videos from navigating)
6. Removes Instagram's own mute/audio overlay indicators
7. Keyboard shortcuts: arrows for seek, space for play/pause, up/down for volume, M for mute

State is persisted in `localStorage` under key `ig-controls-settings`.

## Building for Safari (macOS)

Prerequisites:
- macOS with Xcode installed
- xcrun available (comes with Xcode)

Build command:
```bash
xcrun safari-web-extension-converter /path/to/ig-safari-extension
```

This generates an Xcode project. Open it:
```bash
open Controls-for-Instagram.xcodeproj
```

In Xcode:
1. Select the macOS target
2. Product → Build (⌘B)
3. Safari → Preferences → Extensions → enable the extension
4. For development: Safari → Develop → Allow Unsigned Extensions

## Building for Safari (iOS)

Same converter, different target:
```
xcrun safari-web-extension-converter --ios-project /path/to/ig-safari-extension
```

## Testing

After building and enabling:
1. Open https://www.instagram.com in Safari
2. Go to Reels or a video post
3. Controls should appear at the bottom of the video

If controls don't appear:
- Check Safari → Develop → Web Inspector → Console for errors
- Verify the extension is enabled in Safari Preferences
- The content script only activates on `https://www.instagram.com/*`

## Key implementation details

- Video detection: looks for `<video>` elements with `src` starting with `blob:`
- Reels active video scoring: `visibleRatio - centerPenalty` (higher = more visible + centered)
- Controller injection: attaches to the video's closest positioned ancestor
- Click protection: intercepts clicks on parent `<a>` tags in capture phase, removes `href`
- SPA navigation: polls `location.pathname` on interval, clears old controllers on route change
- Performance: `WeakMap`/`WeakSet` for controller tracking, 500ms polling interval

## No dependencies

This extension intentionally uses zero external dependencies:
- No React, no Plasmo
- No Node.js, no npm
- No build step, no bundler
- Works directly as a WebExtension in Safari

## File paths

All paths are relative to repository root.
