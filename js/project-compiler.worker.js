// ===== CP EDITOR PROJECT COMPILER WORKER =====
// Runs esbuild-wasm entirely inside a Web Worker. The main thread sends a
// snapshot of the active project's text files; no Node.js filesystem is used.
importScripts('../vendor/esbuild/browser.min.js');

const ASSET_LOADERS = {
    '.png': 'dataurl', '.jpg': 'dataurl', '.jpeg': 'dataurl', '.gif': 'dataurl',
    '.svg': 'dataurl', '.webp': 'dataurl', '.avif': 'dataurl', '.ico': 'dataurl',
    '.woff': 'dataurl', '.woff2': 'dataurl', '.ttf': 'dataurl', '.otf': 'dataurl',
    '.mp3': 'dataurl', '.wav': 'dataurl', '.ogg': 'dataurl', '.mp4': 'dataurl',
    '.webm': 'dataurl', '.wasm': 'dataurl', '.pdf': 'dataurl'
};

const SCRIPT_LOADERS = {
    '.ts': 'ts', '.tsx': 'tsx', '.mts': 'ts', '.cts': 'ts',
    '.js': 'js', '.mjs': 'js', '.cjs': 'js', '.jsx': 'jsx',
    '.json': 'json', '.css': 'css', '.txt': 'text', '.html': 'text', '.htm': 'text'
};

// A small browser DOM runtime for TSX projects that do not import React.
// Esbuild's automatic JSX runtime calls jsx/jsxs with props and children.
// The source is bundled into the preview, so no package or network is needed.
const JSX_RUNTIME_NAMESPACE = 'cp-editor-jsx-runtime';
const JSX_RUNTIME_SOURCE = `
const Fragment = Symbol.for('cp.editor.fragment');
const SVG_NS = 'http://www.w3.org/2000/svg';
const SVG_TAGS = new Set(['svg', 'path', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'rect', 'g', 'defs', 'use', 'symbol', 'marker', 'mask', 'pattern', 'linearGradient', 'radialGradient', 'stop', 'clipPath', 'filter', 'feGaussianBlur', 'feOffset', 'feMerge', 'feMergeNode', 'text', 'tspan', 'foreignObject']);
const isNode = value => typeof Node !== 'undefined' && value instanceof Node;
const decorate = (node, html) => {
    try {
        Object.defineProperty(node, 'toString', { configurable: true, value: html });
    } catch {}
    return node;
};
const fragment = children => {
    const node = document.createDocumentFragment();
    append(node, children);
    return decorate(node, () => {
        const container = document.createElement('div');
        container.appendChild(node.cloneNode(true));
        return container.innerHTML;
    });
};
const append = (parent, child) => {
    if (child === null || child === undefined || child === false || child === true) return;
    if (Array.isArray(child)) {
        child.forEach(item => append(parent, item));
        return;
    }
    if (isNode(child)) {
        parent.appendChild(child);
        return;
    }
    parent.appendChild(document.createTextNode(String(child)));
};
const setProps = (element, props) => {
    Object.keys(props || {}).forEach(name => {
        const value = props[name];
        if (name === 'children' || name === 'key') return;
        if (name === 'dangerouslySetInnerHTML') {
            element.innerHTML = value && value.__html !== undefined ? value.__html : (value || '');
            return;
        }
        if (name === 'style') {
            if (value && typeof value === 'object') Object.assign(element.style, value);
            else if (value !== null && value !== undefined) element.setAttribute('style', String(value));
            return;
        }
        if (name === 'className') {
            element.setAttribute('class', value === null || value === undefined ? '' : String(value));
            return;
        }
        if (name === 'htmlFor') {
            element.setAttribute('for', String(value));
            return;
        }
        if (name === 'ref') {
            if (typeof value === 'function') value(element);
            else if (value && typeof value === 'object') value.current = element;
            return;
        }
        if (/^on[A-Z]/.test(name) && typeof value === 'function') {
            element.addEventListener(name.slice(2).toLowerCase(), value);
            return;
        }
        if (value === null || value === undefined || value === false) {
            if (name in element) {
                try { element[name] = false; } catch {}
            }
            element.removeAttribute(name);
            return;
        }
        if (name in element && typeof value !== 'object' && typeof value !== 'function') {
            try { element[name] = value; return; } catch {}
        }
        element.setAttribute(name, value === true ? '' : String(value));
    });
};
const normalize = value => {
    if (value === null || value === undefined || value === false || value === true) return '';
    if (Array.isArray(value)) return fragment(value);
    return value;
};
const render = (type, props) => {
    props = props || {};
    if (type === Fragment) return fragment(props.children);
    if (typeof type === 'function') return normalize(type(props));
    if (typeof type !== 'string') throw new Error('Unsupported JSX element type');
    const element = SVG_TAGS.has(type)
        ? document.createElementNS(SVG_NS, type)
        : document.createElement(type);
    setProps(element, props);
    append(element, props.children);
    return decorate(element, () => element.outerHTML);
};
const jsx = (type, props) => render(type, props);
const jsxs = jsx;
const jsxDEV = jsx;
export { Fragment, jsx, jsxs, jsxDEV };
`;

let initialization = null;

function initializeEsbuild() {
    if (!initialization) {
        initialization = esbuild.initialize({
            // worker:false is important: this file already is a Web Worker.
            worker: false,
            wasmURL: new URL('../vendor/esbuild/esbuild.wasm', self.location.href).href
        });
    }
    return initialization;
}

function normalizePath(path) {
    const parts = [];
    String(path || '/').replace(/\\/g, '/').split('/').forEach(part => {
        if (!part || part === '.') return;
        if (part === '..') {
            if (parts.length) parts.pop();
            return;
        }
        parts.push(part);
    });
    return '/' + parts.join('/');
}

function dirname(path) {
    const normalized = normalizePath(path);
    const index = normalized.lastIndexOf('/');
    return index <= 0 ? '/' : normalized.slice(0, index);
}

function extensionOf(path) {
    const match = String(path).toLowerCase().match(/(\.[^.\/]+)$/);
    return match ? match[1] : '';
}

function decodeDataUrl(data) {
    const comma = String(data || '').indexOf(',');
    if (comma < 0) return new TextEncoder().encode(String(data || ''));
    const head = data.slice(0, comma);
    const raw = data.slice(comma + 1);
    if (/;base64/i.test(head)) {
        const binary = atob(raw);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
        return bytes;
    }
    return new TextEncoder().encode(decodeURIComponent(raw));
}

function loaderFor(path) {
    if (path.toLowerCase().endsWith('.d.ts')) return 'ts';
    const extension = extensionOf(path);
    if (SCRIPT_LOADERS[extension]) return SCRIPT_LOADERS[extension];
    if (ASSET_LOADERS[extension]) return ASSET_LOADERS[extension];
    return 'js';
}

function resolvePath(specifier, importer, resolveDir) {
    const clean = String(specifier || '').split('#')[0].split('?')[0];
    if (clean.startsWith('/')) return normalizePath(clean);
    // For stdin, resolveDir points to a directory rather than a file.
    const from = importer
        ? normalizePath(importer)
        : normalizePath((resolveDir || '/') + '/__stdin__');
    return normalizePath(dirname(from) + '/' + clean);
}

function findFile(files, media, path) {
    const normalized = normalizePath(path);
    const candidates = [normalized];
    if (!/\.[^/]+$/.test(normalized)) {
        ['.ts', '.tsx', '.mts', '.cts', '.js', '.mjs', '.cjs', '.jsx', '.json', '.css']
            .forEach(extension => candidates.push(normalized + extension));
        ['.ts', '.tsx', '.js', '.jsx', '.json']
            .forEach(extension => candidates.push(normalized + '/index' + extension));
        Object.keys(ASSET_LOADERS).forEach(extension => candidates.push(normalized + extension));
    } else if (/\.(?:m?js|cjs|jsx)$/i.test(normalized)) {
        // TypeScript projects commonly import "./file.js" while the source
        // file is still named file.ts. Prefer an exact JS file when present.
        const base = normalized.replace(/\.[^.]+$/, '');
        ['.ts', '.tsx', '.mts', '.cts'].forEach(extension => candidates.push(base + extension));
    }
    for (const candidate of candidates) {
        const inFiles = files instanceof Map
            ? files.has(candidate)
            : Object.prototype.hasOwnProperty.call(files, candidate);
        const inMedia = media instanceof Map
            ? media.has(candidate)
            : media && Object.prototype.hasOwnProperty.call(media, candidate);
        if (inFiles || inMedia) return candidate;
    }
    return null;
}

function isExternalUrl(specifier) {
    return /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(specifier);
}

function serializeError(error) {
    if (error && Array.isArray(error.errors) && error.errors.length) {
        return error.errors.map(item => {
            const location = item.location;
            const where = location
                ? ` (${location.file || 'project'}:${location.line || 1}:${location.column || 1})`
                : '';
            return `${item.text || String(item)}${where}`;
        }).join('\n');
    }
    return error && error.message ? error.message : String(error);
}

// Versions from package.json, so esm.sh gives the versions the project was
// written for, and every package shares one copy of React.
function esmUrl(specifier, files) {
    let versions = {};
    try {
        const pkg = JSON.parse(files.get('/package.json') || '{}');
        versions = { ...pkg.devDependencies, ...pkg.dependencies };
    } catch {}
    const parts = specifier.split('/');
    const name = parts.splice(0, specifier.startsWith('@') ? 2 : 1).join('/');
    const usable = value => /^[\^~]?\d[\w.\-]*$/.test(value || '') ? value : '';
    const version = usable(versions[name]);
    const react = String(usable(versions.react)).replace(/^[\^~]/, '');
    let url = 'https://esm.sh/' + name + (version ? '@' + version : '') + (parts.length ? '/' + parts.join('/') : '');
    if (react && name !== 'react') url += '?deps=react@' + react + (name === 'react-dom' ? '' : ',react-dom@' + react);
    return url;
}

function makeVirtualPlugin(files, media, importMap, importMapBase) {
    const virtualFiles = new Map();
    const virtualMedia = new Map();
    Object.entries(files || {}).forEach(([path, contents]) => {
        virtualFiles.set(normalizePath(path), String(contents == null ? '' : contents));
    });
    Object.entries(media || {}).forEach(([path, dataUrl]) => {
        virtualMedia.set(normalizePath(path), String(dataUrl || ''));
    });
    const imports = importMap && importMap.imports && typeof importMap.imports === 'object'
        ? importMap.imports
        : {};

    const resolveMappedFile = (mapped, importer, resolveDir) => {
        if (isExternalUrl(mapped)) return { path: mapped, external: true };
        const found = findFile(virtualFiles, virtualMedia, resolvePath(mapped, importer, resolveDir));
        return found ? { path: found, namespace: 'cp' } : null;
    };

    return {
        name: 'cp-editor-project-files',
        setup(build) {
            build.onResolve({ filter: /.*/ }, args => {
                const specifier = args.path;

                if (specifier === 'cp-editor-jsx/jsx-runtime' || specifier === 'cp-editor-jsx/jsx-dev-runtime') {
                    return { path: specifier, namespace: JSX_RUNTIME_NAMESPACE };
                }
                if (specifier.startsWith('node:')) {
                    return { errors: [{ text: `Node builtin "${specifier}" is not available in a browser preview. Use a browser-compatible package instead.` }] };
                }
                if (isExternalUrl(specifier)) return { path: specifier, external: true };

                // Respect an import map when the project provides one.
                if (Object.prototype.hasOwnProperty.call(imports, specifier)) {
                    const mapped = resolveMappedFile(imports[specifier], importMapBase, '/');
                    if (mapped) return mapped;
                }
                for (const [prefix, mappedPrefix] of Object.entries(imports)) {
                    if (!prefix.endsWith('/') || !specifier.startsWith(prefix)) continue;
                    const mapped = resolveMappedFile(
                        mappedPrefix + specifier.slice(prefix.length), importMapBase, '/'
                    );
                    if (mapped) return mapped;
                }

                if (specifier.startsWith('.') || specifier.startsWith('/')) {
                    const resolved = resolvePath(specifier, args.importer, args.resolveDir);
                    const found = findFile(virtualFiles, virtualMedia, resolved);
                    if (found) return { path: found, namespace: 'cp' };
                    return {
                        errors: [{
                            text: `Could not resolve "${specifier}"${args.importer ? ` from ${args.importer}` : ''}. Check the file path and extension.`
                        }]
                    };
                }

                // "@/x" is the usual Vite alias for the src folder.
                if (specifier.startsWith('@/')) {
                    const root = (String(args.importer || args.resolveDir + '/').match(/^(.*?\/src)\//) || [])[1] || '/src';
                    const found = findFile(virtualFiles, virtualMedia, root + specifier.slice(1));
                    if (found) return { path: found, namespace: 'cp' };
                    return { errors: [{ text: `Could not resolve "${specifier}"` }] };
                }

                // Browser-only projects can use ESM packages without a Node
                // runtime. Local relative files always take the VFS path above.
                // CSS @import keeps the plain name: the preview recognises Tailwind by it.
                const isCss = args.kind === 'import-rule' || args.kind === 'url-token';
                return { path: isCss ? `https://esm.sh/${specifier}` : esmUrl(specifier, virtualFiles), external: true };
            });

            build.onLoad({ filter: /.*/, namespace: JSX_RUNTIME_NAMESPACE }, () => ({
                contents: JSX_RUNTIME_SOURCE,
                loader: 'js',
                resolveDir: '/'
            }));

            build.onLoad({ filter: /.*/, namespace: 'cp' }, args => {
                const isText = virtualFiles.has(args.path);
                const isMedia = virtualMedia.has(args.path);
                if (!isText && !isMedia) {
                    return { errors: [{ text: `Project file not found: ${args.path}` }] };
                }
                return {
                    // Asset loaders need the original bytes, not the text of a
                    // data: URL (which would be encoded a second time).
                    contents: isText ? virtualFiles.get(args.path) : decodeDataUrl(virtualMedia.get(args.path)),
                    loader: isText ? loaderFor(args.path) : (ASSET_LOADERS[extensionOf(args.path)] || 'dataurl'),
                    resolveDir: dirname(args.path)
                };
            });
        }
    };
}

function projectSources(files, entry) {
    return [entry.source, ...Object.values(files || {})].map(source => String(source || ''));
}

function usesReact(files, entry) {
    return projectSources(files, entry).some(text =>
        /(?:\bfrom\s*|\bimport\s*|\brequire\(\s*)['"]react(?:[\/][^'"]*)?['"]/.test(text) || /\bReact\./.test(text)
    );
}

function usesReactDOM(files, entry) {
    return projectSources(files, entry).some(text =>
        /(?:\bfrom\s*|\bimport\s*|\brequire\(\s*)['"]react-dom(?:[\/][^'"]*)?['"]/.test(text)
    );
}

async function compileEntry(files, media, entry, importMap, importMapBase) {
    await initializeEsbuild();
    const sourcePath = normalizePath(entry.path);
    const jsxOptions = usesReactDOM(files, entry)
        ? { jsx: 'automatic', jsxImportSource: 'react', jsxDev: false }
        : usesReact(files, entry)
            ? { jsx: 'transform' }
            : { jsx: 'automatic', jsxImportSource: 'cp-editor-jsx', jsxDev: false };
    const result = await esbuild.build({
        stdin: {
            contents: String(entry.source == null ? '' : entry.source),
            resolveDir: dirname(sourcePath),
            sourcefile: sourcePath,
            loader: entry.loader || loaderFor(sourcePath)
        },
        bundle: true,
        write: false,
        outfile: 'bundle.js',
        format: entry.format === 'esm' ? 'esm' : 'iife',
        target: 'es2020',
        sourcemap: 'inline',
        logLevel: 'silent',
        ...jsxOptions,
        loader: ASSET_LOADERS,
        // Vite's environment variables. BASE_URL is set by the preview page.
        define: {
            'import.meta.env.BASE_URL': 'globalThis.__CP_BASE__',
            'import.meta.env.DEV': 'false',
            'import.meta.env.PROD': 'true',
            'import.meta.env.MODE': '"production"',
            'import.meta.env': '{"MODE":"production","DEV":false,"PROD":true,"BASE_URL":"/"}'
        },
        plugins: [makeVirtualPlugin(files, media, importMap, importMapBase)]
    });

    const outputFiles = result.outputFiles || [];
    const javascript = outputFiles.find(file => /\.js$/i.test(file.path));
    const css = outputFiles.find(file => /\.css$/i.test(file.path));
    return {
        code: javascript ? javascript.text : '',
        css: css ? css.text : '',
        warnings: (result.warnings || []).map(warning => warning.text)
    };
}

self.onmessage = async event => {
    const { id, files, media, entries, importMap, importMapBase } = event.data || {};
    try {
        const results = [];
        for (const entry of entries || []) {
            const result = await compileEntry(files, media, entry, importMap, importMapBase);
            results.push({ index: entry.index, format: entry.format, ...result });
        }
        self.postMessage({ id, results });
    } catch (error) {
        self.postMessage({ id, error: serializeError(error) });
    }
};
