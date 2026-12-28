const CACHE_NAME = 'codeplay-pro-v66';
const PREVIEW_MARK = '__cp_preview__/';
const PREVIEW_DOCS = 'cp-preview-docs-v1';
const MIME = {
    js:'text/javascript', mjs:'text/javascript', cjs:'text/javascript', json:'application/json',
    css:'text/css', html:'text/html', htm:'text/html', svg:'image/svg+xml', png:'image/png',
    jpg:'image/jpeg', jpeg:'image/jpeg', gif:'image/gif', webp:'image/webp', ico:'image/x-icon',
    wasm:'application/wasm', txt:'text/plain', xml:'application/xml', glb:'model/gltf-binary',
    gltf:'model/gltf+json', mp3:'audio/mpeg', ogg:'audio/ogg', wav:'audio/wav',
    mp4:'video/mp4', webm:'video/webm', woff2:'font/woff2', ttf:'font/ttf', pdf:'application/pdf'
};
function mimeFor(path) {
    const e = (path.split('.').pop() || '').toLowerCase();
    return MIME[e] || 'application/octet-stream';
}
function cpKVMany(keys) {
    return new Promise((res, rej) => {
        const r = indexedDB.open('codeplay', 1);
        r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains('kv')) r.result.createObjectStore('kv'); };
        r.onerror = () => rej(r.error);
        r.onsuccess = () => {
            const db = r.result, out = {}, tx = db.transaction('kv', 'readonly'), os = tx.objectStore('kv');
            let left = keys.length;
            if (!left) { db.close(); res(out); return; }
            keys.forEach(k => {
                const q = os.get(k);
                q.onsuccess = () => { if (q.result !== undefined) out[k] = q.result; if (--left === 0) { db.close(); res(out); } };
                q.onerror = () => { if (--left === 0) { db.close(); res(out); } };
            });
        };
    });
}
function dataUrlBytes(data) {
    const comma = data.indexOf(','), head = data.slice(0, comma), raw = data.slice(comma + 1);
    if (!/;base64/i.test(head)) return { bytes: decodeURIComponent(raw), type: (head.match(/^data:([^;]+)/i) || [])[1] || 'text/plain' };
    const bin = atob(raw), arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return { bytes: arr, type: (head.match(/^data:([^;]+)/i) || [])[1] || 'application/octet-stream' };
}
async function servePreview(req) {
    const u = new URL(req.url), idx = u.pathname.indexOf('/' + PREVIEW_MARK);
    const cached = await caches.open(PREVIEW_DOCS).then(c => c.match(req));
    if (cached) return new Response(cached.body, { status: cached.status, headers: {
        'Content-Type': cached.headers.get('Content-Type') || 'text/plain', 'Cache-Control': 'no-store' } });
    let rel = decodeURIComponent(u.pathname.slice(idx + PREVIEW_MARK.length + 1));
    const prefix = u.pathname.slice(0, idx + PREVIEW_MARK.length + 1);
    let token = '', rest = rel;
    if (/^r\d+-[a-z0-9]+\//i.test(rel)) { const i = rel.indexOf('/'); token = rel.slice(0, i); rest = rel.slice(i + 1); }
    let pageDir = '';
    if (token) {
        const meta = await caches.open(PREVIEW_DOCS).then(c => c.match(prefix + token + '/preview-meta.json'));
        if (meta) try { pageDir = (await meta.json()).pageDir || ''; } catch {}
    }
    let store = null;
    try { const kv = await cpKVMany(['store']); store = kv.store; } catch {}
    const project = store && store.projects && store.projects.find(x => x.id === store.activeId);
    const candidates = [...new Set([rest, pageDir + rest, pageDir + 'public/' + rest].map(p => p.replace(/^\/+/, '')))];
    for (const p of candidates) {
        if (project && project.files && typeof project.files[p] === 'string') {
            return new Response(project.files[p], { status: 200, headers: { 'Content-Type': mimeFor(p), 'Cache-Control': 'no-store' } });
        }
    }
    if (project) {
        const id = project.id, n = project.mediaChunks || 0;
        const keys = n ? Array.from({ length: n }, (_, i) => 'media:' + id + ':' + i) : ['media:' + id];
        let chunks = {};
        try { chunks = await cpKVMany(keys); } catch {}
        for (const p of candidates) {
            for (const ch of Object.values(chunks)) {
                if (ch && typeof ch[p] === 'string') {
                    const b = dataUrlBytes(ch[p]);
                    return new Response(b.bytes, { status: 200, headers: { 'Content-Type': b.type, 'Cache-Control': 'no-store' } });
                }
            }
        }
    }
    return new Response('Not found: ' + rest, { status: 404, headers: { 'Cache-Control': 'no-store' } });
}



const ASSETS = [
    './index.html',
    './css/base.css',
    './css/editor.css',
    './css/console.css',
    './css/preview.css',
    './css/panels.css',
    './css/selection.css',
    './css/security.css',
    './js/01-pwa-splash.js',
    './js/02-default-code.js',
    './js/03-storage.js',
    './js/04-editor-init.js',
    './js/05-files.js',
    './js/06-error-checker.js',
    './js/06b-project-compiler.js',
    './js/project-compiler.worker.js',
    './js/ts-lint.worker.js',
    './js/30-typescript.js',
    'https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.2/mode/jsx/jsx.min.js',
    './vendor/esbuild/browser.min.js',
    './vendor/esbuild/esbuild.wasm',
    './js/07-run-code.js',
    './js/08-virtual-preview.js',
    './js/09-console.js',
    './js/10-preview.js',
    './js/11-search-replace.js',
    './js/12-edit-actions.js',
    './js/13-touch-selection.js',
    './js/14-toolbar.js',
    './js/15-snippets.js',
    './js/16-settings.js',
    './js/17-menu-keys.js',
    './js/18-import.js',
    './js/19-projects.js',
    './js/20-project-actions.js',
    './js/21-media-viewer.js',
    './js/22-file-tree.js',
    './js/23-zip.js',
    './js/24-notifications.js',
    './js/25-pwa-install.js',
    './js/26-welcome-shortcuts.js',
    './js/27-security-scanner.js',
    './js/28-boot.js',
    './js/29-native-app.js',
    './manifest.json',
    './icons/icon-72.png',
    './format-registry.js',
    'https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.2/addon/mode/loadmode.min.js',
    './model-tester.html',
    './blogger-viewer/index.html',
    './blogger-viewer/style.css',
    './blogger-viewer/app.js',
    './blogger-viewer/expression.js',
    './blogger-viewer/renderer.js',
    './blogger-viewer/preview-shim.js',
    './blogger-viewer/mock-data.js',
    'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.2/addon/lint/lint.min.css',
    'https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.2/addon/lint/lint.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/jshint/2.13.6/jshint.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.2/theme/monokai.min.css',
    'https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.2/theme/material.min.css',
    'https://cdnjs.cloudflare.com/ajax/libs/js-beautify/1.14.9/beautify.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/js-beautify/1.14.9/beautify-css.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/js-beautify/1.14.9/beautify-html.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css',
    'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/webfonts/fa-solid-900.woff2',
    'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/webfonts/fa-brands-400.woff2',
    'https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.2/codemirror.min.css',
    'https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.2/theme/dracula.min.css',
    'https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.2/addon/hint/show-hint.min.css',
    'https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.2/addon/fold/foldgutter.min.css',
    'https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.2/codemirror.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.2/mode/htmlmixed/htmlmixed.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.2/mode/css/css.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.2/mode/javascript/javascript.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.2/mode/xml/xml.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.2/addon/edit/closetag.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.2/addon/edit/closebrackets.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.2/addon/edit/matchbrackets.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.2/addon/selection/active-line.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.2/addon/hint/show-hint.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.2/addon/hint/html-hint.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.2/addon/hint/css-hint.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.2/addon/hint/javascript-hint.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.2/addon/search/search.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.2/addon/search/searchcursor.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.2/addon/fold/foldcode.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.2/addon/fold/foldgutter.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.2/addon/fold/brace-fold.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.2/addon/fold/xml-fold.min.js'
];

// Install — سب files cache کرو
self.addEventListener('install', e => {
    console.log('[SW] Installing...');
    e.waitUntil(
        caches.open(CACHE_NAME).then(cache => {
            console.log('[SW] Caching assets...');
            return Promise.allSettled(
                ASSETS.map(url => cache.add(url).catch(err => console.warn('[SW] Failed to cache:', url)))
            );
        }).then(() => {
            console.log('[SW] Installed!');
            return self.skipWaiting();
        })
    );
});

// Activate — پرانا cache ہٹاؤ
self.addEventListener('activate', e => {
    console.log('[SW] Activating...');
    e.waitUntil(
        caches.keys().then(keys =>
            Promise.all(
                keys
                    .filter(key => key !== CACHE_NAME)
                    .map(key => {
                        console.log('[SW] Deleting old cache:', key);
                        return caches.delete(key);
                    })
            )
        ).then(() => {
            console.log('[SW] Activated!');
            return self.clients.claim();
        })
    );
});

// Fetch — virtual preview files first, otherwise cache/network
self.addEventListener('fetch', e => {
    if (e.request.method !== 'GET') return;
    const u = new URL(e.request.url);
    if (u.pathname.includes('/' + PREVIEW_MARK)) {
        e.respondWith(servePreview(e.request).catch(() => new Response('Preview error', { status: 500 })));
        return;
    }

    e.respondWith(
        caches.match(e.request).then(cached => {
            if (cached) {
                console.log('[SW] Serving from cache:', e.request.url);
                return cached;
            }

            return fetch(e.request).then(response => {
                // صرف valid response cache کرو
                if (!response || response.status !== 200 || response.type === 'opaque') {
                    return response;
                }

                const toCache = response.clone();
                caches.open(CACHE_NAME).then(cache => {
                    cache.put(e.request, toCache);
                });

                return response;
            }).catch(() => {
                // Offline ہے اور cache میں بھی نہیں — خالی response
                return new Response('Offline - content not cached', {
                    status: 503,
                    statusText: 'Service Unavailable'
                });
            });
        })
    );
});

// Message — client سے update کا کہے تو
self.addEventListener('message', e => {
    if (e.data && e.data.type === 'SKIP_WAITING') {
        self.skipWaiting();
    }
});
