# Code Playground Pro — «Import Every File» Upgrade

## Problem solved
Previously non-whitelisted files were skipped on import (`TEXT_FILES`, `MEDIA_TYPES`, `accept=".html,.htm,.css,.js,.txt"`, `addMedia()` image/audio only). Now **every imported file enters the project**, whether via **Open File**, **Add File**, or **ZIP Import**.

## How it works
1. `format-registry.js` (new) — 724 format entries from the cleaned plan:
   - `TEXT` (354): opens in CodeMirror, editable, with 148 CodeMirror 5 modes loaded on demand (`CodeMirror.autoLoadMode` + `modeURL`).
   - `BINARY` (374): preserved as Base64 data URL in `p.media` with MIME type; never opened as text (so `.gguf`, `.safetensors`, `.glb`, `.zip`, `.mp4` etc. stay byte-identical).
   - Unknown extension → content sniffing (NUL / control-byte ratio / strict UTF-8) decides text vs binary.
2. File tree shows a correct icon per format (🖼️ 🎵 🎬 📦 🔤 🧊 🧠 📄 ⚙️).
3. Clicking a binary asset opens an info/download viewer (image/audio/video/PDF preview when possible, plus Download button); text files open in the editor with syntax highlighting.
4. ZIP Export already writes `p.files` + `p.media` back — so all binary assets round-trip byte-for-byte.
5. `sw.js` caches `format-registry.js`; dynamically loaded CodeMirror modes are cached at runtime by the existing cache-first fetch handler.

## 3D Model Tester integration (GLB / GLTF / OBJ / STL)
- `model-tester.html` copied from `RochTools/tool` (`tools/model-tester.html`) with a small `postMessage` hook added.
- Clicking a `.glb`, `.gltf`, `.obj` or `.stl` file in the project tree (or opening it via `openFile`) opens a popup with the model tester iframe and sends the file bytes directly from IndexedDB/project storage — no re-upload needed.
- The popup header includes **Download** and **Close**; the tester's own Upload/Drag-drop controls still work too.
- Powered by Three.js + GLTFLoader / OBJLoader / STLLoader (loaded from jsDelivr, cached at runtime by the service worker).

## Files to copy into RochTools/cp-editor
- `index.html` (replace)
- `model-tester.html` (new file next to `index.html`)
- `sw.js` (replace; `CACHE_NAME` already bumped to `codeplay-pro-v25`)
- `format-registry.js` (new file next to `index.html`)

## Large-project stability (crash fixes)
- **Prioritized + batched ZIP import**: `index.html`, `style.css`, `script.js`, `package.json` first → other web/text files → code/text → binary assets last. UI yields every 8 files so the progress bar and browser stay responsive.
- **O(1) `withMedia()`**: previously compiled one RegExp per media file and scanned the HTML once per asset (1000 assets = 1000 regex builds + 1000 scans → freeze). Now a single pass over the text with a hash-map lookup; inline cap 4 MB per asset / 24 MB total so srcdoc never explodes.
- **Chunked IndexedDB media storage**: `p.media` is no longer written as one 100+ MB record; it is split into ~2 MB chunks (`media:<id>:<index>`) with backward-compatible loading of legacy `media:<id>` records.
- **Lazy/paginated file tree**: builds an O(N) directory index once and renders only ~120 root rows / ~80 rows per expanded folder, with «Show more» pagination instead of thousands of DOM nodes and O(N·folders) recursion.
- **Open-tab cap**: max 12 extra CodeMirror Docs; oldest non-main doc is evicted automatically.

Verified: `withMedia` on 1000 assets + 12 KB HTML → 2 ms; tree index for 10,000 files / 200 folders → 26 ms; priority ordering and chunk round-trip passed.

## Runtime / Run-button stability (preview crash fixes)
- **No Base64 in `srcdoc`**: `withMedia()` now replaces referenced asset paths with short `blob:` URLs created lazily from `data:` URLs. Only assets actually referenced by the project text are converted (single regex pass).
- **Lazy fetch() assets**: the preview shim receives a `blob:` asset URL from the parent instead of a multi-megabyte Base64 string via `postMessage` (no giant structured clones).
- **Linked CSS/JS guard**: linked files > 2 MB are not converted into `data:` URLs.
- **Console guards**: log arguments truncated to 4 KB before `postMessage`, `JSON.stringify` size-guarded, console DOM capped at 300 lines.
- **JSHint guard**: lint skipped on files > 500 KB (prevents the `text.replace(/[^\n]/g,' ').split('')` char-array explosion).
- **Linear line counting** for error line mapping + an 8 MB `srcdoc` safety cap with a clear warning instead of a crash.

Verified: 10,000 media assets (~1.4 GB of Base64) with 4 referenced → 4 Blob URLs, 158-char preview, 6 ms; 1,000 referenced assets → 36 KB preview (was ~140 MB), 73 ms.

## ES modules & relative URLs in Run (virtual preview filesystem)
- Preview iframe now uses a real hierarchical URL `/__cp_preview__/<run>/<page>` controlled by `sw.js` (with `allow-same-origin` on the sandbox; `indexedDB`, `localStorage`, `sessionStorage` and `navigator.serviceWorker` are stubbed inside preview).
- `sw.js` serves the generated HTML + text files from Cache Storage (`cp-preview-docs-v1`, with correct `text/javascript` MIME for modules) and binary media on demand from IndexedDB media chunks — no Base64 in `srcdoc`, no giant `postMessage`.
- Relative ES module imports (`import './config.js'`), nested modules (`../shared/lib.js`), `fetch('./data.json')`, CSS `url()`, images, fonts and WASM all resolve natively; console errors and `unhandledrejection` are forwarded.
- Fixed `dbRun()` to tolerate IDB callbacks that do not return a request — this was silently breaking chunked media persistence (`saveMedia`).
- Falls back to the earlier `srcdoc` + `blob:` path when no service worker is available (e.g. `file://`).

Verified in Chromium end-to-end: nested module imports + JSON fetch + CSS + PNG from IndexedDB chunks (`HELLO FROM MODULE | NESTED OK | JSON OK | img=1 | css=rgb(1, 2, 3)`); nested project page `game/index.html` with `../shared/lib.js` + 800 extra files ran in 546 ms with zero errors; 18-file ZIP import preserved 10 text + 8 binary files.

## Limits & security (kept)
- Path traversal (`..`) blocked; `__MACOSX` / `.DS_Store` ignored.
- Max **20 MB per file**, **100 MB uncompressed project**, **100 MB ZIP upload**, 10000 files per ZIP (constants `MAX_FILE_BYTES`, `MAX_PROJECT_BYTES`, `MAX_ZIP_BYTES` at top of the script).
- Binary assets stored as `data:` URLs (≈33% base64 overhead, so a 100 MB project uses ~133 MB in IndexedDB); `navigator.storage.persist()` is requested on startup to reduce eviction risk. For even larger projects, store `Blob` objects in IndexedDB instead of Base64.
- Binary assets are never executed.

## Verification performed
Imported a test ZIP with 18 mixed files (HTML/CSS/JS/PY/MD/YAML/JSON/GLSL/VTT + PNG/GLB/WOFF2/GGUF/safetensors/MP4/ZIP + text & binary `.dat`): **18/18 imported, 0 skipped, 18/18 byte-identical after ZIP export round-trip.**
