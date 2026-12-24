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

## Limits & security (kept)
- Path traversal (`..`) blocked; `__MACOSX` / `.DS_Store` ignored.
- Max **20 MB per file**, **100 MB uncompressed project**, **100 MB ZIP upload**, 10000 files per ZIP (constants `MAX_FILE_BYTES`, `MAX_PROJECT_BYTES`, `MAX_ZIP_BYTES` at top of the script).
- Binary assets stored as `data:` URLs (≈33% base64 overhead, so a 100 MB project uses ~133 MB in IndexedDB); `navigator.storage.persist()` is requested on startup to reduce eviction risk. For even larger projects, store `Blob` objects in IndexedDB instead of Base64.
- Binary assets are never executed.

## Verification performed
Imported a test ZIP with 18 mixed files (HTML/CSS/JS/PY/MD/YAML/JSON/GLSL/VTT + PNG/GLB/WOFF2/GGUF/safetensors/MP4/ZIP + text & binary `.dat`): **18/18 imported, 0 skipped, 18/18 byte-identical after ZIP export round-trip.**
