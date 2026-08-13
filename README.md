# Loom MP4 Downloader

A small Chrome extension that downloads the MP4 for the Loom video open in the active tab. It works directly with Loom's video URL API and does not depend on the page's player controls or DOM.

## Install

1. Clone or download this repository.
2. Open `chrome://extensions` in Chrome.
3. Enable **Developer mode**.
4. Click **Load unpacked** and select this repository's root directory.
5. Pin **Loom MP4 Downloader** from Chrome's extensions menu if desired.

## Use

1. Open a Loom `/share/…` or `/embed/…` video page.
2. Click the extension icon.
3. Click **Download MP4**.

The extension requests a fresh, short-lived signed MP4 URL when you click the button, then starts a normal Chrome download. It first checks Loom's transcoded URL and falls back to other MP4 sources when available.

## Privacy and limitations

- The extension only attempts to download videos you can already watch.
- Public videos need no Loom account. Private or SSO-protected workspace videos require you to be signed in to Loom in the same Chrome profile.
- Password-protected videos are not supported.
- HLS-only videos are not converted. If Loom does not expose an MP4, the extension reports that no MP4 is available.
- Signed CDN URLs expire quickly and are never cached by the extension.
- No viewing data, credentials, or video URLs are sent anywhere except Loom and its CDN.

## Development

The extension uses Manifest V3 with no runtime dependencies, build step, content script, or injected page code. After changing a file, click the reload button for the extension on `chrome://extensions`.

To regenerate the toolbar icons on Windows:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\generate-icons.ps1
```
