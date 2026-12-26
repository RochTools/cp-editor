// ===== RUN CODE =====
let fileUrls = {};
const MAX_SRCDOC_CHARS = 8 * 1024 * 1024; // safety cap for generated preview document
let previewVirtualMode = false; // true when the SW virtual filesystem serves the preview
let previewAssets = {};   // media path -> short blob: URL (only used in srcdoc fallback)
let previewBlobUrls = [];
function ensurePreviewAsset(path) {
    if (Object.prototype.hasOwnProperty.call(previewAssets, path)) return previewAssets[path];
    const media = (store && active().media) || {};
    const data = media[path];
    if (!data) return null;
    try {
        // a sandboxed (Safe) preview cannot open the editor's blob: URLs
        const url = active().trusted ? dataUrlToBlobUrl(data) : data;
        previewAssets[path] = url;
        previewBlobUrls.push(url);
        return url;
    } catch { return null; }
}
function preparePreviewAssets() {
    if (previewVirtualMode) return; // SW serves assets lazily by their real relative paths
    previewBlobUrls.forEach(u => URL.revokeObjectURL(u));
    previewBlobUrls = [];
    previewAssets = {};
    const media = (store && active().media) || {};
    const paths = Object.keys(media);
    if (!paths.length) return;
    // One pass over project text to find referenced asset paths
    const refs = new Set();
    const re = /["'`(](?:\.\.?\/|\/)*([^"'`)\r\n]+)(?=["'`)`])/g;
    Object.values(codeStorage).forEach(val => {
        if (typeof val !== 'string' || !val) return;
        let m;
        while ((m = re.exec(val))) refs.add(m[1].replace(/^\/+/, ''));
    });
    paths.forEach(path => { if (refs.has(path)) ensurePreviewAsset(path); });
}
function withMedia(text) {
    if (!Object.keys(previewAssets).length) return text;
    return text.replace(/(["'`(])(?:\.\.?\/|\/)*([^"'`)\r\n]+)(?=["'`)`])/g, (m, open, raw, at, all) => {
        if (!active().trusted && !/url\(\s*$/i.test(all.slice(Math.max(0, at - 8), open === '(' ? at + 1 : at))) return m;
        const path = raw.replace(/^\/+/, '');
        return Object.prototype.hasOwnProperty.call(previewAssets, path) ? open + previewAssets[path] : m;
    });
}
let lastPage = 'html'; // the HTML page the user opened last
function mainPage() {
    const filled = k => !!(codeStorage[k] || '').trim();
    if (filled(lastPage) && langOf(lastPage) === 'html') return lastPage;
    if (filled('html')) return 'html';
    return Object.keys(codeStorage).filter(k => /\.html?$/i.test(k) && filled(k))
        .sort((a, b) => a.split('/').length - b.split('/').length)[0] || 'html';
}
// Safe mode: ES modules run through an import map of data: URLs
function safeModules(html, page) {
    if (!/type\s*=\s*["']module["']/i.test(html)) return html;
    const files = {};
    Object.keys(codeStorage).forEach(k => files[MAIN[k] || k] = codeStorage[k]);
    const resolve = (spec, from) => decodeURIComponent(new URL(spec, 'http://x/' + from).pathname.slice(1));
    const rewrite = (code, from) => code.replace(/(\bfrom\s*|\bimport\s*\(?\s*)(["'])((?:\.{1,2})?\/(?!\/)[^"'\n]+)\2/g,
        (m, a, q, spec) => a + q + 'cp:/' + resolve(spec, from) + q);
    const data = (path) => 'data:' + (path.endsWith('.json') ? 'application/json' : 'text/javascript') + ';charset=utf-8,' +
        encodeURIComponent(withMedia(path.endsWith('.json') ? files[path] : rewrite(files[path], path)));
    const imports = {};
    Object.keys(files).filter(p => /\.(m?js|json)$/i.test(p)).forEach(p => imports['cp:/' + p] = data(p));
    html = html.replace(/<script\b[^>]*type\s*=\s*["']importmap["'][^>]*>([\s\S]*?)<\/script>/gi, (m, json) => {
        try {
            for (const [k, v] of Object.entries(JSON.parse(json).imports || {})) {
                const local = !/^([a-z][a-z0-9+.-]*:|\/\/)/i.test(v);
                const path = local ? resolve(v, page) : null;
                if (local && k.endsWith('/')) {
                    // folder mapping such as "three/addons/": one entry per file in it
                    Object.keys(files).filter(p => p.startsWith(path) && /\.(m?js|json)$/i.test(p))
                        .forEach(p => imports[k + p.slice(path.length)] = data(p));
                } else imports[k] = path !== null && path in files ? data(path) : v;
            }
        } catch {}
        return '';
    });
    html = html.replace(/<script\b([^>]*type\s*=\s*["']module["'][^>]*)>([\s\S]*?)<\/script>/gi, (m, attrs, body) => {
        const src = attrs.match(/\bsrc\s*=\s*["']([^"']+)["']/i);
        if (!src) return '<script type="module">' + rewrite(body, page) + '<\/script>';
        const path = resolve(src[1], page);
        return path in files ? '<script type="module">import "cp:/' + path + '";<\/script>' : m;
    });
    return '<script type="importmap">' + JSON.stringify({ imports }).replace(/</g, '\\u003c') + '<\/script>' + html;
}
function buildProject(options = {}) {
    const raw = !!options.raw;
    preparePreviewAssets();
    const page = mainPage();
    const dir = page.slice(0, page.lastIndexOf('/') + 1);
    fileUrls = {};
    const used = {};
    const byPath = p => {
        const plain = p.replace(/^(\.\/|\/)/, '');
        // first next to the page, then from the project root
        for (const path of [new URL(p, 'http://x/' + dir).pathname.slice(1), plain]) {
            const key = Object.keys(MAIN).find(k => MAIN[k] === path) || path;
            if (Object.prototype.hasOwnProperty.call(codeStorage, key)) return { key, path };
        }
        return null;
    };
    const url = (type, f) => {
        used[f.key] = true;
        const u = 'data:' + type + ';charset=utf-8,' + encodeURIComponent(withMedia(codeStorage[f.key]));
        fileUrls[u] = f.path;
        return u;
    };
    const rawHtml = codeStorage[page] || '';
    let html = previewVirtualMode || raw ? rawHtml : safeModules(rawHtml, MAIN[page] || page);
    if (!previewVirtualMode) {
        html = html.replace(/(<link\b[^>]*\bhref\s*=\s*["'])([^"']+\.css)(["'])/gi, (m, a, p, z) => byPath(p) ? a + url('text/css', byPath(p)) + z : m);
        // In raw mode the compiler replaces script tags itself. Keeping their
        // positions intact is what lets it support safe srcdoc previews too.
        if (!raw) {
            html = html.replace(/(<script\b[^>]*\bsrc\s*=\s*["'])([^"']+\.js)(["'])/gi, (m, a, p, z) => byPath(p) ? a.replace('<script', '<script crossorigin="anonymous"') + url('text/javascript', byPath(p)) + z : m);
        }
    }
    const css = previewVirtualMode ? (used.css || page !== 'html' ? '' : codeStorage.css) : withMedia(used.css || page !== 'html' ? '' : codeStorage.css);
    const js = previewVirtualMode ? (used.js || page !== 'html' ? '' : codeStorage.js) : withMedia(used.js || page !== 'html' ? '' : codeStorage.js);
    return { html: previewVirtualMode ? html : withMedia(html), css, js };
}
const lineMap = { html: 1, js: 1 };
function errorPlace(d) {
    if (!d.line) return '';
    if (!d.own) return ' (' + (fileUrls[d.src] || 'external file') + ', line ' + d.line + ')';
    return d.line >= lineMap.js ? ' (JS tab, line ' + (d.line - lineMap.js + 1) + ')' : ' (HTML tab, line ' + (d.line - lineMap.html + 1) + ')';
}
// runs inside the preview, before the user's code
function previewShim(virtual) {
    Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: {
        register: () => Promise.resolve({}), ready: new Promise(() => {}), addEventListener() {} } });
    // keep preview isolated from the editor's IndexedDB
    try { Object.defineProperty(window, 'indexedDB', { configurable: true, value: { open() { throw new Error('indexedDB is disabled in preview'); } } }); } catch {}
    ['localStorage', 'sessionStorage'].forEach(name => {
        const data = new Map();
        Object.defineProperty(window, name, { configurable: true, value: {
            getItem: k => data.has(String(k)) ? data.get(String(k)) : null,
            setItem: (k, v) => data.set(String(k), String(v)),
            removeItem: k => data.delete(String(k)),
            clear: () => data.clear(),
            key: i => [...data.keys()][i] ?? null,
            get length() { return data.size; } } });
    });
    // fetch() of a project file is answered by the editor
    if (!virtual) {
        const realFetch = window.fetch.bind(window), waiting = new Map();
        let count = 0;
        window.addEventListener('message', e => {
            if (e.source !== parent || !e.data || !waiting.has(e.data.cpReply)) return;
            waiting.get(e.data.cpReply)(e.data);
            waiting.delete(e.data.cpReply);
        });
        // images/audio whose paths are built in code are requested from the editor
        const known = new Map(), rawSet = Element.prototype.setAttribute;
        const local = v => !!v && !/^([a-z][a-z0-9+.-]*:|\/\/|#)/i.test(v);
        const load = (el, v) => {
            const apply = url => {
                rawSet.call(el, 'src', url);
                if (el.tagName === 'SOURCE' && el.parentNode && el.parentNode.load) el.parentNode.load();
            };
            el.cpWanted = v;
            if (known.has(v)) return apply(known.get(v));
            waiting.set(++count, reply => {
                if (reply.asset) known.set(v, reply.asset);
                if (el.cpWanted === v) apply(reply.asset || v);
            });
            parent.postMessage({ cpFile: v, id: count }, '*');
        };
        [HTMLImageElement, HTMLMediaElement, HTMLSourceElement].forEach(type => {
            const d = Object.getOwnPropertyDescriptor(type.prototype, 'src');
            Object.defineProperty(type.prototype, 'src', { configurable: true, enumerable: true, get: d.get,
                set(v) { v = String(v); if (local(v)) load(this, v); else { this.cpWanted = v; d.set.call(this, v); } } });
        });
        Element.prototype.setAttribute = function (name, v) {
            if (String(name).toLowerCase() === 'src' && /^(IMG|AUDIO|VIDEO|SOURCE)$/.test(this.tagName) && local(String(v))) return load(this, String(v));
            return rawSet.call(this, name, v);
        };
        const RealAudio = window.Audio;
        window.Audio = function (src) { const a = new RealAudio(); if (src !== undefined) a.src = src; return a; };
        window.Audio.prototype = RealAudio.prototype;
        // elements written in HTML or added with innerHTML
        const check = el => { const v = el.getAttribute('src'); if (local(v) && el.cpWanted !== v) load(el, v); };
        new MutationObserver(list => list.forEach(m => {
            if (m.type === 'attributes') { if (/^(IMG|AUDIO|VIDEO|SOURCE)$/.test(m.target.tagName)) check(m.target); return; }
            m.addedNodes.forEach(n => {
                if (n.nodeType !== 1) return;
                if (/^(IMG|AUDIO|VIDEO|SOURCE)$/.test(n.tagName)) check(n);
                n.querySelectorAll('img,audio,video,source').forEach(check);
            });
        })).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
        // older loaders (three.js FileLoader and others) use XMLHttpRequest
        const xhr = XMLHttpRequest.prototype, realOpen = xhr.open, realSend = xhr.send;
        xhr.open = function (method, url, ...rest) {
            const base = document.baseURI.split(/[?#]/)[0].replace(/[^\/]*$/, '');
            let v = String(url);
            if (v.startsWith(base)) v = v.slice(base.length);
            this.cpPath = local(v) && rest[0] !== false ? v : null;
            return realOpen.call(this, method, this.cpPath ? 'data:,' : url, ...rest);
        };
        xhr.send = function (body) {
            const path = this.cpPath;
            if (!path) return realSend.call(this, body);
            waiting.set(++count, reply => {
                if (this.cpPath !== path) return;
                const found = reply.asset || (reply.body !== null ? 'data:' + reply.type + ';charset=utf-8,' + encodeURIComponent(reply.body) : null);
                if (!found) console.warn('File not found in project: ' + path);
                realOpen.call(this, 'GET', found || 'about:blank', true);
                realSend.call(this);
            });
            parent.postMessage({ cpFile: path, id: count }, '*');
        };
        window.fetch = (input, options) => {
            const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
            const base = document.baseURI.split(/[?#]/)[0].replace(/[^\/]*$/, '');
            const rel = url.startsWith(base) ? url.slice(base.length) : url;
            if (/^([a-z][a-z0-9+.-]*:|\/\/)/i.test(rel)) return realFetch(input, options);
            return new Promise(resolve => {
                waiting.set(++count, reply => {
                    if (reply.body === null && !reply.asset) { console.warn('File not found in project: ' + rel); resolve(new Response('Not found', { status: 404 })); }
                    else if (reply.asset) resolve(realFetch(reply.asset));
                    else resolve(new Response(reply.body, { headers: { 'Content-Type': reply.type } }));
                });
                parent.postMessage({ cpFile: rel, id: count }, '*');
            });
        };
    }
}
let pageDir = '';
window.addEventListener('message', e => {
    const frame = document.getElementById('previewFrame').contentWindow;
    if (e.source !== frame || !e.data || typeof e.data.cpFile !== 'string') return;
    const path = decodeURIComponent(new URL(e.data.cpFile, 'http://x/' + pageDir).pathname.slice(1));
    const key = Object.keys(MAIN).find(k => MAIN[k] === path) || path;
    const media = (store && active().media) || {};
    let body = null, asset = null, type = 'text/plain';
    if (Object.prototype.hasOwnProperty.call(media, path)) { asset = ensurePreviewAsset(path); }
    else if (Object.prototype.hasOwnProperty.call(codeStorage, key)) body = codeStorage[key];
    if (path.endsWith('.json')) type = 'application/json';
    frame.postMessage({ cpReply: e.data.id, body, asset, type }, '*');
});
