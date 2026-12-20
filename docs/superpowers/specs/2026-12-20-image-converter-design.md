# Image-Converter — Design Document

**Date:** 2026-12-20  
**Status:** Approved  
**Project:** Image-Converter (offline, privacy-first image converter)

---

## 1. Intent and why

A privacy-focused image converter that runs completely offline on desktop (Windows/macOS) and web, with zero uploads and zero tracking. All conversion happens on-device; no image bytes and no telemetry ever leave the machine.

Existing converters are either upload-to-server web apps or heavy desktop software. This tool gives users a small, offline-capable converter they can run without an internet connection, an account, or trusting a third party with their photos.

---

## 2. Goals, non-goals, anti-goals

### Goals
- Convert images between common formats entirely on-device.
- Zero network access at runtime: no telemetry, no update checks, no uploads, no phoning home.
- Identical user experience whether running as a Tauri app, an Electron app, or a plain web page.
- Simple, professional UI: drop a file, pick output format and quality, preview, download.
- Broad format support in both directions: PNG, JPEG/JPG, WebP, AVIF, GIF, BMP, TIFF (HEIC best-effort).

### Non-goals (v1)
- Batch or concurrent conversion (one file at a time).
- Image editing (resize, crop, filters, color adjustments).
- Cloud sync, user accounts, sharing, or any server component.
- Plugins or extensibility.

### Anti-goals (would make this a failure even if it technically works)
- Any image bytes leaving the device.
- Any network request at runtime.
- Requiring users to install runtimes (Node, Rust, Python) manually.
- An AI-generated, generic-looking UI (the app must look designed and professional).

---

## 3. Constraints

- **Offline-first:** all codecs ship inside the app/bundle; no remote fetching of codecs or assets.
- **Two desktop backends maintained in parallel:** Tauri (Rust) and Electron (Node).
- **Shared frontend** so the UI and behavior stay identical across Tauri, Electron, and browser.
- **Professional appearance:** clean typography, spacing, borders, motion, and interaction states; avoid AI-slop tells (gradient text, glossy blobs, purple gradients, emoji labels, uppercase tracked labels).
- **App icons:** left to the builder's imagination (distinctive, not copied from any existing app).

---

## 4. Approaches considered

| Approach | Verdict |
|---|---|
| Tauri only | Rejected — user asked for Electron too. |
| Electron only | Rejected — user asked for Tauri too. |
| Web PWA only | Rejected — doesn't give native desktop apps on macOS/Windows. |
| Tauri + Electron + shared frontend | **Selected.** Matches "desktop/mac and web, user picks the shell." |

---

## 5. The build (parts decided)

### Shared frontend (`app/`)
- Vanilla HTML/CSS/JS, no framework; small, runs identically in both wrappers.
- File input + drag-and-drop drop zone.
- Format and quality controls, before/after preview, download.
- Small backend adapter so the same page works in Tauri, Electron, or a browser:
  - Tauri adapter → `invoke('convert_image', ...)`
  - Electron adapter → `ipcRenderer.invoke('convert-image', ...)`
  - Browser fallback → client-side conversion via `createImageBitmap` + canvas `toBlob` (limited format set, keeps the web page functional offline).

### Tauri backend (`tauri/`)
- Rust. `tauri` crate + `image` crate for decode/encode.
- One command `convert_image` accepts file bytes + target format + quality and returns converted bytes.
- Formats via `image` crate features: PNG, JPEG, WebP, GIF, BMP, TIFF; AVIF/HEIC best-effort depending on available codec features.

### Electron backend (`electron/`)
- Node.js. `sharp` npm package for decode/encode.
- One IPC handler `convert-image` accepts a Buffer + options and returns a Buffer.
- Formats: PNG, JPEG, WebP, AVIF, GIF, TIFF, BMP.

### Web build
- Same `app/` frontend bundled statically; runs offline in any modern browser (client-side fallback where WASM/codecs aren't available).

---

## 6. What's left to the builder

- Exact v1 format priority order (recommend: PNG↔JPEG↔WebP first, AVIF/GIF/TIFF after).
- App icon concepts (imagination: a clean, mark-style icon — not a copy of any existing converter).
- Code-signing / notarization plans for macOS distribution (both wrappers need it for unsigned-app warnings).
- Choice of simple bundler/copy step for the frontend (no framework build required).

---

## 7. Calls I made in this design

1. Vanilla JS frontend (no framework) so it's small and runs identically in both wrappers.
2. Adapter pattern so one frontend serves Tauri, Electron, and browser.
3. Rust `image` crate for Tauri, `sharp` for Electron.
4. One-file-at-a-time conversion for v1 (keeps scope tight).
5. No framework, no build step for the frontend beyond a simple bundler/copy.
6. Professional UI requirements added (clean spacing, typography, motion; no AI-slop tells).
7. App icons left to builder imagination.

---

*Approved by user on 2026-12-20. Next step: plan via superpowers:writing-plans.*
