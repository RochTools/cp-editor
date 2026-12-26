# esbuild-wasm 0.25.5

Self-hosted browser build of `esbuild-wasm` 0.25.5.

- Source: https://www.npmjs.com/package/esbuild-wasm/v/0.25.5
- Repository: https://github.com/evanw/esbuild
- License: MIT (see `LICENSE.md`)
- Files: `browser.min.js` (browser API) and `esbuild.wasm` (WebAssembly binary)

The pinned files are included so the compiler can also be cached by the PWA
service worker instead of being downloaded from a CDN on every run.
