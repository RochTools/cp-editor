// Syntax check for TypeScript and JSX files, using the esbuild that ships with the editor.
importScripts('../vendor/esbuild/browser.min.js');
const ready = esbuild.initialize({ wasmURL: '../vendor/esbuild/esbuild.wasm', worker: false });

onmessage = async ({ data: { id, code, loader } }) => {
    let errors = [];
    try {
        await ready;
        await esbuild.transform(code, { loader, jsx: 'automatic' });
    } catch (error) {
        const lines = code.split('\n');
        errors = (error.errors || []).filter(e => e.location).map(e => {
            // esbuild counts the column in bytes (Urdu and Arabic take more than one)
            const bytes = new TextEncoder().encode(lines[e.location.line - 1] || '');
            const ch = new TextDecoder().decode(bytes.slice(0, e.location.column)).length;
            return { line: e.location.line - 1, ch, message: e.text };
        });
    }
    postMessage({ id, errors });
};
