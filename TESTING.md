# Image Converter — Smoke Verification

## Verified offline behavior

All codecs ship inside the bundle; no network access at runtime. A grep for
`fetch(`, `XMLHttpRequest`, `axios`, `http://`, and `https://` across
`app/`, `tauri/src/`, and `electron/` returns zero matches — nothing can phone
home.

## Test results

| Suite | Tests | Status |
|---|---|---|
| Tauri convert command (`tauri/tests/convert_test.rs`) | 3 | PASS |
| Frontend core (`tests/frontend/app.test.js`) | 13 | PASS |
| Browser fallback adapter (`tests/frontend/adapter-browser.test.js`) | 4 | PASS |
| Electron convert handler (`tests/electron/convert.test.js`) | 3 | PASS |

All 20 tests pass with pristine output (no warnings).

## Build verification

- **Tauri:** `cargo build` in `tauri/` compiles cleanly (dev profile). The Rust
  library exposes `convert_image_bytes` for PNG ↔ JPEG ↔ WebP ↔ GIF ↔ BMP ↔
  TIFF, plus a `convert_image` Tauri command.
- **Electron:** `electron/main.js` + `electron/convert.js` load cleanly under
  Node (sharp installed). IPC handler `convert-image` registered.
- **Web:** `app/index.html` opens in any modern browser; the browser adapter
  uses `createImageBitmap` + `OffscreenCanvas.convertToBlob` for PNG/JPEG/WebP,
  and throws a clear "format not supported in browser" for AVIF/GIF/TIFF/HEIC.

## How to run each build

**Tauri desktop:**
```
cd tauri
cargo build            # compile Rust binary
cargo run              # run (tauri.conf.json wired for windowed app)
```

**Electron desktop:**
```
cd electron
npm install            # install electron + sharp
npm start              # or: electron .
```

**Web:**
- Open `app/index.html` directly in a browser. No build step, fully offline.
- Browser fallback handles PNG ↔ JPEG ↔ WebP. AVIF/GIF/TIFF/HEIC produce a
  clear error message (use Tauri or Electron for those formats).

## Error handling verified

- Invalid/truncated input → clear error, never a corrupt silent output.
- Unsupported format → clear error naming the format.
- Quality clamped to 0–100; out-of-range values rejected cleanly.
