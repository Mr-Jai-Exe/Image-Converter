# Image Converter

A privacy-focused, fully offline image converter for desktop (Tauri and Electron) and web. Zero uploads, zero tracking — all conversion happens on your device.

## Features

- **Privacy-first**: No network access at runtime. No telemetry, no uploads, no phoning home.
- **Cross-platform**: Runs on Windows and macOS as a native desktop app (Tauri and Electron), plus any modern browser.
- **Broad format support**: PNG ↔ JPEG ↔ WebP ↔ AVIF ↔ GIF ↔ BMP ↔ TIFF (both directions).
- **Professional UI**: Clean, modern interface with drag-and-drop, live preview, quality slider, and file-size info.
- **Zero-install web**: Open `app/index.html` directly in any browser — no build step required.

## Project Structure

```
Image-Converter/
├── app/                          # Shared frontend (vanilla HTML/CSS/JS)
│   ├── index.html                # App shell
│   ├── style.css                 # Professional styling (design tokens, responsive)
│   ├── app.js                    # Core UI logic + adapter dispatch
│   ├── adapter.js                # Environment detection + adapter resolver
│   ├── adapter-tauri.js          # Tauri backend bridge
│   ├── adapter-electron.js       # Electron backend bridge
│   └── adapter-browser.js        # Browser fallback (createImageBitmap + canvas)
├── tauri/                        # Tauri desktop backend (Rust)
│   ├── Cargo.toml                # Rust dependencies (image crate)
│   ├── src/
│   │   ├── main.rs               # App entry + window + command registration
│   │   ├── lib.rs                # Library entry (testable core)
│   │   └── commands/
│   │       └── convert.rs        # convert_image command (decode → encode)
│   ├── tauri.conf.json           # Tauri config (window, bundle, allowlist)
│   ├── icons/icon.ico            # Windows app icon
│   └── tests/convert_test.rs     # Rust unit tests
├── electron/                     # Electron desktop backend (Node.js)
│   ├── main.js                   # Main process + IPC handler
│   ├── preload.js                # contextBridge expose
│   ├── convert.js                # sharp-based conversion (testable core)
│   ├── package.json              # npm deps + electron-builder config
│   └── release/                  # Built installers (gitignored)
├── icon/                         # App icon source + rendered PNGs
│   ├── icon.svg                  # Vector source
│   └── icon-*.png                # 16px–1024px renders
├── tests/
│   ├── frontend/app.test.js      # Frontend unit tests (quality clamp, etc.)
│   ├── frontend/adapter-browser.test.js
│   └── electron/convert.test.js  # Electron convert handler tests
├── TESTING.md                    # Offline smoke verification
└── README.md                     # This file
```

## Quick Start

### Web (no install)

Open `app/index.html` in any modern browser. The browser adapter handles PNG ↔ JPEG ↔ WebP natively. AVIF, GIF, BMP, and TIFF show a clear "format not supported in browser" message — use the desktop app for those.

### Electron Desktop

```powershell
cd electron
npm install
npx electron .
```

Or run the built Windows installer:
```
electron/release/Image Converter Setup 0.1.0.exe
```

### Tauri Desktop

```powershell
cd tauri
cargo run --release
```

Or run the compiled binary:
```
tauri/target/release/image-converter.exe
```

## Building Installers

### Electron (Windows NSIS installer)

```powershell
cd electron
npm install
npx electron-builder --win
```

Output: `electron/release/Image Converter Setup 0.1.0.exe`

macOS (`.dmg`) and Linux (`.AppImage`) installers require building on those respective platforms.

### Tauri (Windows `.exe`)

```powershell
cd tauri
cargo build --release
```

Output: `tauri/target/release/image-converter.exe`

For signed/distributable bundles, configure `tauri.conf.json` bundle fields (certificateThumbprint, etc.) and use `cargo tauri build` on the matching platform.

## Architecture

A single vanilla-JS frontend (`app/`) talks to a thin backend adapter:

| Environment | Backend | Codec Library |
|---|---|---|
| Tauri desktop | Rust (`invoke('convert_image')`) | `image` crate |
| Electron desktop | Node (`ipcRenderer.invoke('convert-image')`) | `sharp` |
| Browser | `createImageBitmap` + `OffscreenCanvas.convertToBlob` | Browser-native |

One file is converted at a time. The adapter pattern keeps the UI identical across all three environments.

## Privacy & Security

- **Zero network calls**: Verified by grep — no `fetch()`, `XMLHttpRequest`, `axios`, or `http(s)://` anywhere in `app/`, `tauri/src/`, or `electron/`.
- **No telemetry**: No update checks, no analytics, no crash reporting.
- **No uploads**: All image bytes stay in memory on your device.
- **Secure Electron**: `contextIsolation: true`, `nodeIntegration: false`, preload script exposes only the `convert-image` IPC method.

## Testing

```powershell
# Frontend (Node built-in test runner)
node --test tests/frontend/app.test.js tests/frontend/adapter-browser.test.js

# Electron (Node built-in test runner)
node --test tests/electron/convert.test.js

# Tauri (cargo)
cd tauri
cargo test --test convert_test
```

All 20 tests pass with pristine output.

## Design Decisions

- **Vanilla JS, no framework**: Small footprint, runs identically everywhere, no build step for web.
- **Adapter pattern**: One frontend serves Tauri, Electron, and browser — no duplicated UI code.
- **Rust `image` crate for Tauri**: Memory-safe, no runtime dependencies, broad format support.
- **`sharp` for Electron**: Production-grade image processing with excellent format coverage.
- **One file at a time (v1)**: Keeps scope tight; batch conversion can be added later.

## License

MIT
