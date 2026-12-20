# Image-Converter Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a privacy-focused, fully offline image converter for desktop (Windows/macOS via Tauri and Electron) and web, converting images between PNG, JPEG, WebP, AVIF, GIF, BMP, TIFF (HEIC best-effort) with zero uploads and zero tracking, using a shared professional UI.

**Architecture:** A single vanilla-JS frontend (`app/`) talks to a thin backend adapter. The Tauri backend is Rust (`image` crate, `invoke('convert_image')`); the Electron backend is Node (`sharp`, `ipcRenderer.invoke('convert-image')`). A browser fallback uses `createImageBitmap` + canvas `toBlob`. One file converted at a time.

**Tech Stack:** Rust (`tauri`, `image`), Node.js (`electron`, `sharp`), vanilla HTML/CSS/JS.

**Spec:** `projects/Image-Converter/docs/superpowers/specs/2026-12-20-image-converter-design.md`

## Global Constraints

- Offline-first: all codecs ship inside the bundle; no network access at runtime.
- Zero uploads, zero tracking, no telemetry, no update checks.
- Identical UI/behavior across Tauri, Electron, and browser builds.
- One file converted at a time (v1).
- Professional UI: clean typography, spacing, borders, motion, interaction states; no AI-slop tells (gradient text, glossy blobs, purple gradients, emoji labels, uppercase tracked labels).
- App icons left to builder imagination (distinctive, not copied from any existing app).
- Formats: PNG, JPEG/JPG, WebP, AVIF, GIF, BMP, TIFF (HEIC best-effort), both directions.

## Review Focus

The following input classes / failure modes are implied by the spec but not all are exercised by a task's own tests; each gets pinned to the owning task below:

1. **Unsupported source format** → converter returns a clear error, never a corrupt silent output. (Tauri Task 4 test, Electron Task 6 test)
2. **Zero-byte / truncated input file** → converter reports invalid input instead of crashing. (Tauri Task 4 test, Electron Task 6 test)
3. **Extreme quality value (0 or 100, or out of range)** → clamped or rejected with a clear message, never a broken image. (Frontend Task 3 test)
4. **Large image (multi-megapixel)** → conversion completes without OOM; progress/preview stays responsive. (Frontend Task 3 test, smoke test Task 13)
5. **Offline browser with no WASM codec** → browser fallback degrades gracefully with a clear "format not supported in browser" message. (Browser adapter Task 8 test)

---

## File Structure

| File | Responsibility |
|---|---|
| `app/index.html` | Shell: drop zone, controls, preview panes, download button. |
| `app/style.css` | Professional styling (tokens, layout, motion, states). |
| `app/app.js` | Frontend core: file handling, format/quality state, preview, download, adapter dispatch. |
| `app/adapter.js` | Selects Tauri/Electron/browser adapter at runtime; exposes `convert(file, format, quality)`. |
| `app/adapter-tauri.js` | Tauri bridge: `invoke('convert_image', ...)`. |
| `app/adapter-electron.js` | Electron bridge: `ipcRenderer.invoke('convert-image', ...)`. |
| `app/adapter-browser.js` | Browser fallback: `createImageBitmap` + canvas `toBlob`. |
| `tauri/Cargo.toml` | Rust deps: `tauri`, `image` (png, jpeg, webp, gif, bmp, tiff features). |
| `tauri/src/main.rs` | Tauri app entry, window config. |
| `tauri/src/commands/convert.rs` | `convert_image` command: decode → encode → return bytes or error. |
| `tauri/tauri.conf.json` | Tauri config (allowlist, identifier, product name). |
| `electron/main.js` | Electron main: window creation, security (contextIsolation, nodeIntegration off). |
| `electron/preload.js` | Preload: exposes `ipcRenderer.invoke` bridge to renderer via contextBridge. |
| `electron/package.json` | Electron + `sharp` deps, build scripts. |
| `icon/icon.svg` | App icon source (imagination). |
| `tests/tauri/convert_test.rs` | Tests for the Tauri convert command (unit + integration). |
| `tests/electron/convert.test.js` | Tests for the Electron sharp handler. |
| `tests/frontend/app.test.js` | Frontend unit tests (quality clamping, adapter dispatch, preview). |

---

## Tasks

### Task 1: Scaffold project structure and manifests

**Files:**
- Create: `projects/Image-Converter/app/index.html`
- Create: `projects/Image-Converter/app/style.css`
- Create: `projects/Image-Converter/app/app.js`
- Create: `projects/Image-Converter/app/adapter.js`
- Create: `projects/Image-Converter/app/adapter-tauri.js`
- Create: `projects/Image-Converter/app/adapter-electron.js`
- Create: `projects/Image-Converter/app/adapter-browser.js`
- Create: `projects/Image-Converter/tauri/Cargo.toml`
- Create: `projects/Image-Converter/tauri/src/main.rs`
- Create: `projects/Image-Converter/tauri/src/commands/convert.rs`
- Create: `projects/Image-Converter/tauri/tauri.conf.json`
- Create: `projects/Image-Converter/electron/main.js`
- Create: `projects/Image-Converter/electron/preload.js`
- Create: `projects/Image-Converter/electron/package.json`
- Create: `projects/Image-Converter/icon/icon.svg`
- Create: `projects/Image-Converter/tests/tauri/convert_test.rs`
- Create: `projects/Image-Converter/tests/electron/convert.test.js`
- Create: `projects/Image-Converter/tests/frontend/app.test.js`
- Create: `projects/Image-Converter/README.md`

**Interfaces:** None (scaffolding only; interfaces defined in Tasks 2–8).

- [ ] **Step 1: Create all directory scaffolding and empty manifest/source files** (listed above), with package names `image-converter` (Rust) and `image-converter` (Node), Tauri identifier `com.imageconverter.app`, Electron product name "Image Converter".
- [ ] **Step 2: Verify file tree matches the File Structure table** (`ls -R` or equivalent).
- [ ] **Step 3: Commit** `git add -A && git commit -m "scaffold project structure and manifests"`

---

### Task 2: Professional shared frontend UI (HTML + CSS)

**Files:**
- Modify: `projects/Image-Converter/app/index.html`
- Modify: `projects/Image-Converter/app/style.css`

**Interfaces:**
- Consumes: nothing.
- Produces: DOM structure and CSS classes consumed by Task 3 (`#drop-zone`, `#file-input`, `#format-select`, `#quality-slider`, `#preview-original`, `#preview-result`, `#download-btn`, `.converting`, `.error`, `.success`).

- [ ] **Step 1: Write `index.html`** — drop zone with file input, format select (PNG/JPEG/WebP/AVIF/GIF/BMP/TIFF), quality slider (0–100), original/result preview panes, convert/download buttons, error/success message areas. All labels sentence-case, no emoji, no gradient text.
- [ ] **Step 2: Write `style.css`** — design tokens (color, spacing, radius, shadow), clean layout, hover/focus states, loading motion, success/error states, responsive for desktop and mobile. Professional, not AI-slop: no purple gradients, no glossy blobs, no uppercase tracked labels.
- [ ] **Step 3: Visual check** — open `index.html` in a browser; confirm layout renders without console errors and looks clean at desktop width.
- [ ] **Step 4: Commit** `git add app/index.html app/style.css && git commit -m "add professional shared frontend UI"`

---

### Task 3: Frontend core logic and adapter dispatch

**Files:**
- Modify: `projects/Image-Converter/app/app.js`
- Modify: `projects/Image-Converter/app/adapter.js`

**Interfaces:**
- Consumes: DOM IDs from Task 2; adapter modules from Tasks 5/7/8.
- Produces: `convertFile(file, format, quality)` returning a promise that resolves to a Blob or rejects with a clear error; quality clamped to 0–100; preview URL management; download trigger.

- [ ] **Step 1: Write failing test `tests/frontend/app.test.js`** — `clampQuality(0)` → 0, `clampQuality(100)` → 100, `clampQuality(150)` → 100, `clampQuality(-10)` → 0; `selectAdapter` returns tauri/electron/browser based on environment flags. Expected: FAIL (functions not defined).
- [ ] **Step 2: Implement `app.js`** — file reader, quality clamp, format normalization (jpeg→jpg), adapter dispatch with clear error messages for unsupported format / invalid input / oversize file.
- [ ] **Step 3: Implement `adapter.js`** — detects `__TAURI__` / `require('electron')` / browser at load time, exports the matching adapter's `convert`.
- [ ] **Step 4: Run frontend test** `npx vitest run tests/frontend/app.test.js` (or jest) — Expected: PASS.
- [ ] **Step 5: Commit** `git add app/app.js app/adapter.js tests/frontend/app.test.js && git commit -m "add frontend core logic and adapter dispatch"`

---

### Task 4: Tauri backend convert command (Rust)

**Files:**
- Modify: `projects/Image-Converter/tauri/Cargo.toml`
- Modify: `projects/Image-Converter/tauri/src/commands/convert.rs`
- Modify: `projects/Image-Converter/tauri/src/main.rs`

**Interfaces:**
- Consumes: file bytes (`Vec<u8>`), target format string, quality u8.
- Produces: `Result<Vec<u8>, String>` — converted bytes or a clear error string. Registered as Tauri command `convert_image`.

- [ ] **Step 1: Add `image` crate features to `Cargo.toml`** — `image = { version = "0.25", features = ["png", "jpeg", "webp", "gif", "bmp", "tiff"] }` (AVIF/HEIC best-effort via optional features if available).
- [ ] **Step 2: Write failing test `tests/tauri/convert_test.rs`** — decode a small PNG, re-encode to JPEG, assert output is valid JPEG bytes and non-empty; invalid bytes → error. Expected: FAIL (`convert_image` not defined).
- [ ] **Step 3: Implement `convert.rs`** — `convert_image(bytes, format, quality) -> Result<Vec<u8>, String>`: use `image::io::Reader::with_cursor` to detect format, decode to `DynamicImage`, encode to target format with quality where applicable, return bytes or a clear error string for unsupported/truncated input.
- [ ] **Step 4: Register command in `main.rs`** — `tauri::Builder::default().invoke_handler(tauri::generate_handler![convert_image])`.
- [ ] **Step 5: Run Tauri test** `cargo test --test convert_test` — Expected: PASS.
- [ ] **Step 6: Commit** `git add tauri/ tests/tauri/ && git commit -m "add Tauri convert command"`

---

### Task 5: Tauri adapter and frontend wiring

**Files:**
- Modify: `projects/Image-Converter/app/adapter-tauri.js`

**Interfaces:**
- Consumes: `window.__TAURI__.__tauri__.invoke` (Tauri API).
- Produces: `convert(file, format, quality)` → reads file as ArrayBuffer, calls `invoke('convert_image', { bytes, format, quality })`, returns Blob or throws with the error string from Rust.

- [ ] **Step 1: Implement `adapter-tauri.js`** — `invoke('convert_image', ...)` bridge; convert Uint8Array → ArrayBuffer; map Rust error string to thrown Error; return `new Blob([bytes], { type: mime })`.
- [ ] **Step 2: Smoke-check** — `tauri dev` build compiles without errors (invoke handler signature matches frontend call).
- [ ] **Step 3: Commit** `git add app/adapter-tauri.js && git commit -m "add Tauri adapter"`

*Parallel note: Task 5 and Task 7 are independent adapters and can be developed in parallel once Task 3's adapter interface is fixed.*

---

### Task 6: Electron backend convert handler (Node + sharp)

**Files:**
- Modify: `projects/Image-Converter/electron/package.json`
- Modify: `projects/Image-Converter/electron/main.js`

**Interfaces:**
- Consumes: IPC `convert-image` with `{ buffer, format, quality }`.
- Produces: IPC reply with converted `Buffer` or a thrown error with a clear message. Handler registered in Electron main process.

- [ ] **Step 1: Add `sharp` to `package.json`** and install.
- [ ] **Step 2: Write failing test `tests/electron/convert.test.js`** — pass a small PNG buffer, assert returned buffer is valid JPEG and non-empty; invalid buffer → throws clear error. Expected: FAIL (handler not defined).
- [ ] **Step 3: Implement IPC handler in `main.js`** — `ipcMain.handle('convert-image', async (event, { buffer, format, quality }) => { ... sharp(buffer).toFormat(...).jpeg({quality}) ...toBuffer() ... })` with try/catch returning clear error strings.
- [ ] **Step 4: Run Electron test** — Expected: PASS.
- [ ] **Step 5: Commit** `git add electron/ tests/electron/ && git commit -m "add Electron convert handler"`

---

### Task 7: Electron adapter and preload bridge

**Files:**
- Modify: `projects/Image-Converter/electron/preload.js`
- Modify: `projects/Image-Converter/app/adapter-electron.js`

**Interfaces:**
- Consumes: `contextBridge.exposeInMainWorld` API in preload; `ipcRenderer.invoke('convert-image', ...)`.
- Produces: `convert(file, format, quality)` → reads file as ArrayBuffer, invokes IPC, returns Blob or throws clear error.

- [ ] **Step 1: Implement `preload.js`** — contextBridge exposing `window.convertImageAPI.convert({buffer, format, quality})` → `ipcRenderer.invoke('convert-image', ...)`; contextIsolation on, nodeIntegration off.
- [ ] **Step 2: Implement `adapter-electron.js`** — reads file via FileReader, calls the preload-exposed API, returns Blob or throws.
- [ ] **Step 3: Smoke-check** — `electron .` launches without IPC errors (preload bridge signature matches handler).
- [ ] **Step 4: Commit** `git add electron/preload.js app/adapter-electron.js && git commit -m "add Electron adapter and preload bridge"`

*Parallel note: Task 7 can proceed in parallel with Task 5 once Task 3's adapter interface is fixed.*

---

### Task 8: Browser fallback adapter

**Files:**
- Modify: `projects/Image-Converter/app/adapter-browser.js`

**Interfaces:**
- Consumes: `createImageBitmap`, `HTMLCanvasElement`, `canvas.toBlob`.
- Produces: `convert(file, format, quality)` → decode to bitmap, draw to canvas, `toBlob` for supported formats (PNG/JPEG/WebP); throws clear "format not supported in browser" for AVIF/GIF/TIFF/HEIC where the browser lacks a codec.

- [ ] **Step 1: Write failing test** — browser adapter throws for AVIF input with a clear message; returns Blob for JPEG output. Expected: FAIL.
- [ ] **Step 2: Implement `adapter-browser.js`** — `createImageBitmap` + canvas `toBlob`; quality mapping; clear error for unsupported formats.
- [ ] **Step 3: Run test** — Expected: PASS.
- [ ] **Step 4: Commit** `git add app/adapter-browser.js && git commit -m "add browser fallback adapter"`

---

### Task 9: App icon (imagination)

**Files:**
- Create: `projects/Image-Converter/icon/icon.svg`
- Create: `projects/Image-Converter/icon/icon.png` (rendered at 1024, 512, 256, 128, 64, 32, 16)

**Interfaces:** None (asset only; referenced by `tauri.conf.json` and `electron/package.json`).

- [ ] **Step 1: Design icon** — distinctive mark-style icon (not a copy of any existing converter): suggest a stylized "image + arrow" or geometric frame motif, flat, two-to-three color palette, works at 16px and 1024px.
- [ ] **Step 2: Render PNG sizes** — 1024, 512, 256, 128, 64, 32, 16 from the SVG.
- [ ] **Step 3: Wire into manifests** — `tauri.conf.json` `icon` path; Electron `package.json` `icon` / `mac` / `windows` icon fields.
- [ ] **Step 4: Commit** `git add icon/ && git commit -m "add app icon"`

---

### Task 10: Wiring — connect frontend to adapters end-to-end

**Files:**
- Modify: `projects/Image-Converter/app/app.js`
- Modify: `projects/Image-Converter/app/index.html` (script tags)

**Interfaces:**
- Consumes: adapter `convert` from Task 3; DOM from Task 2.
- Produces: full user flow — drop/select file → pick format + quality → convert → show result preview → download.

- [ ] **Step 1: Wire `app.js`** — drop zone + file input events, format/quality state, convert call, preview URLs (revoke old), download via `URL.createObjectURL` + anchor click, error/success UI states.
- [ ] **Step 2: Load `index.html` in browser** (browser adapter path), convert a sample PNG→JPEG, confirm preview updates and download works without console errors.
- [ ] **Step 3: Commit** `git add app/app.js app/index.html && git commit -m "wire frontend to adapters end-to-end"`

---

### Task 11: Offline / smoke verification (both wrappers + web)

**Files:**
- Create: `projects/Image-Converter/TESTING.md` (optional)

**Interfaces:** None.

- [ ] **Step 1: Tauri build** — `cargo tauri build` (or `cargo tauri dev`) produces a desktop binary; convert a sample image end-to-end offline (network disabled).
- [ ] **Step 2: Electron build** — `electron-builder` or `electron .` runs; convert a sample image end-to-end offline.
- [ ] **Step 3: Web build** — open `app/index.html` directly in a browser; browser adapter converts PNG→JPEG/WebP offline.
- [ ] **Step 4: Verify no network** — confirm no outbound requests in DevTools Network tab during any conversion (uBlock/DevTools or equivalent).
- [ ] **Step 5: Commit** `git add TESTING.md && git commit -m "document offline smoke verification"`

*Adversarial review gate: before merging to main, a fresh reviewer checks the whole branch — confirm zero network calls, professional UI, both wrappers build, error handling for invalid/truncated input.*

---

## Self-Review (done)

1. **Spec coverage:** Every spec section maps to tasks: goals (Tasks 2–11), non-goals (out of scope explicitly), anti-goals (Task 11 zero-network check), constraints (offline in Task 11, two backends Tasks 4–8, shared frontend Tasks 2–3/10, professional UI Task 2, formats Tasks 4/6/8), app icons (Task 9).
2. **Step scan:** Each step is one actionable thing (write test / run test / implement signature / commit). No TBD lines; no function bodies where signature+tests determine them.
3. **Type consistency:** `convert(file, format, quality)` used identically in adapters (Tasks 5/7/8); Tauri `convert_image(bytes, format, quality)` and Electron `convert-image({buffer, format, quality})` match their frontend callers.
4. **Review Focus:** all five input classes pinned to owning tasks with tests (Tasks 4, 6, 3, 11, 8).
5. **Proportion:** Plan is ~2× the spec length — acceptable for a two-backend project; code blocks limited to signatures and small algorithm notes.

---

**Plan complete and saved to `projects/Image-Converter/docs/superpowers/plans/2026-12-20-image-converter-plan.md`. Please review the plan. Does it capture what you want?**

For execution I recommend **Native** — I implement every task myself in this session, then one fresh reviewer checks the whole branch. The tasks are tightly coupled through shared interfaces (the adapter contract), so subagent-per-task would cost more context-switching than it's worth here; a single reviewer at the end is cheaper and faster, and a shipped mistake (network call, data loss) is caught by the Task 11 smoke check plus the reviewer.

Which execution approach should we use, or would you like changes to the plan first?
