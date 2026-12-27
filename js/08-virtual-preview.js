// ===== SW VIRTUAL PREVIEW FILESYSTEM =====
// sw.js serves /__cp_preview__/<run>/<path> from Cache Storage (HTML + text) and
// IndexedDB (binary media chunks), so ES modules and relative URLs work natively.
const PREVIEW_PREFIX = location.pathname.replace(/[^/]*$/, '') + '__cp_preview__/';
const PREVIEW_DOC_CACHE = 'cp-preview-docs-v1';
let previewRunId = 0, previewRunToken = '';
async function runCodeNow() {
    codeStorage[currentFile] = editor.getValue();
    if (isBloggerTheme(currentFile)) return runBloggerPreview(currentFile);
    let usingSW = false;
    const trusted = !!active().trusted;
    document.getElementById('previewFrame').setAttribute('sandbox', 'allow-scripts allow-modals' + (trusted ? ' allow-same-origin' : ''));
    document.getElementById('previewMode').innerHTML = trusted ? '<i class="fas fa-exclamation-triangle"></i> Full' : '<i class="fas fa-lock"></i> Safe';
    if (trusted && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
        try {
            await navigator.serviceWorker.ready;
            if (!navigator.serviceWorker.controller) await new Promise(r => setTimeout(r, 200));
            usingSW = !!navigator.serviceWorker.controller;
        } catch {}
    }
    previewVirtualMode = usingSW;
    const pageName = MAIN[mainPage()] || mainPage();
    pageDir = pageName.slice(0, pageName.lastIndexOf('/') + 1);
    let previewProject;
    try {
        previewProject = await compileProjectForPreview();
    } catch (error) {
        const message = error && error.message ? error.message : String(error);
        addConsoleMessage('error', 'Project build failed: ' + message);
        showNotification('⚠️ Project build failed: ' + message, 'error');
        document.getElementById('statusText').textContent = 'Build failed';
        return;
    }
    let { html, css, js } = previewProject || buildProject();

    const output = document.getElementById('consoleOutput');
    output.innerHTML = '<div class="console-line info"><i class="fas fa-play"></i><span>Running...</span><span class="console-timestamp">' + getTime() + '</span></div>';
    document.getElementById('consoleContainer').classList.add('open');
    ({ html, css } = await cpTailwind({ html, css }));

    const fullCode = `<!DOCTYPE html>
<html><head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>${css}</style>
<script>
// base address for apps that use import.meta.env.BASE_URL (routers, public files)
(function (usesBase) {
    const found = location.pathname.match(/^.*__cp_preview__\\/[^\\/]+\\//);
    window.__CP_BASE__ = found ? found[0] : '/';
    if (found && usesBase) history.replaceState(null, '', found[0]);
})(${js.includes('__CP_BASE__')});
<\/script>
<script>
(${previewShim})(${usingSW ? 'true' : 'false'});
window.addEventListener('message', e => {
    if (e.source !== parent || !e.data || typeof e.data.cpEval !== 'string') return;
    try { const r = (0, eval)(e.data.cpEval); if (r !== undefined) parent.postMessage({type:'info',args:['← ' + String(r)]}, '*'); }
    catch(err) { parent.postMessage({type:'error',args:[String(err)]}, '*'); }
});
window.onerror = function(msg,src,line,col,err) {
    parent.postMessage({type:'error',args:['Error: '+msg],line:line,own:!src||src==='about:srcdoc'||src===location.href,src:src}, '*');
};
window.addEventListener('unhandledrejection', e => {
    parent.postMessage({type:'error',args:['Unhandled rejection: '+(e.reason && e.reason.message ? e.reason.message : String(e.reason))]}, '*');
});
const _log=console.log, _err=console.error, _warn=console.warn, _info=console.info;
const cleanArg = a => {
    if (typeof a === 'string') return a.length > 4000 ? a.slice(0,4000) + '… [' + a.length + ' chars]' : a;
    if (a && typeof a === 'object') {
        try { const s = JSON.stringify(a); return s && s.length > 4000 ? '[Object ' + s.length + ' chars — truncated]' : a; }
        catch { return '[Unserializable]'; }
    }
    return a;
};
const postConsole = (type, a) => parent.postMessage({type, args: a.map(cleanArg)}, '*');
console.log = (...a) => { postConsole('log', a); _log(...a); };
console.error = (...a) => { postConsole('error', a); _err(...a); };
console.warn = (...a) => { postConsole('warn', a); _warn(...a); };
console.info = (...a) => { postConsole('info', a); _info(...a); };
console.success = (...a) => { postConsole('success', a); };
<\/script></head><body>${html}
<script>
try { ${js} } catch(e) { parent.postMessage({type:'error',args:[e.toString()]}, '*'); }
<\/script></body></html>`;

    if (fullCode.length > MAX_SRCDOC_CHARS) {
        if (!trusted && await askFullMode('This project is too large for Safe mode. In Full mode its code can read and delete all projects saved in the editor.')) {
            active().trusted = true;
            return persist().then(runCode);
        }
        showNotification('⚠️ Preview too large (' + Math.round(fullCode.length / 1048576) + ' MB). Simplify the main page or remove huge inline data.', 'warn');
        return;
    }
    // linear newline count (no multi-MB array allocation)
    const countLines = str => { let n = 1; for (let i = 0; i < str.length; i++) if (str.charCodeAt(i) === 10) n++; return n; };
    const headEnd = fullCode.indexOf('</head><body>', fullCode.indexOf('console.success ='));
    lineMap.html = headEnd >= 0 ? countLines(fullCode.slice(0, headEnd)) : 1;
    lineMap.js = lineMap.html + countLines(html) + 1;

    const frame = document.getElementById('previewFrame');
    // keep the loading screen until the new page has loaded
    showLoading(true);
    frame.addEventListener('load', previewLoaded);
    frameStarted = true;
    if (usingSW) {
        previewRunToken = 'r' + (++previewRunId) + '-' + Date.now().toString(36);
        const base = location.origin + PREVIEW_PREFIX + previewRunToken + '/';
        const enc = p => p.split('/').map(encodeURIComponent).join('/');
        // Sync latest edits + media chunks to IndexedDB so the SW can serve them
        await persist();
        const cache = await caches.open(PREVIEW_DOC_CACHE);
        await cache.put(base + 'preview-meta.json', new Response(JSON.stringify({ pageDir }), {
            headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } }));
        await cache.put(base + enc(pageName), new Response(fullCode, {
            headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } }));
        const PEMIME = { js:'text/javascript', mjs:'text/javascript', cjs:'text/javascript', json:'application/json', css:'text/css', html:'text/html', htm:'text/html', svg:'image/svg+xml', wasm:'application/wasm', xml:'application/xml', txt:'text/plain' };
        let cachedBytes = 0;
        const textEntries = Object.entries(codeStorage).filter(([k, text]) =>
            typeof text === 'string' && text.length <= 2 * 1024 * 1024 && (MAIN[k] || k) !== pageName);
        for (let i = 0; i < textEntries.length && cachedBytes < 24 * 1024 * 1024; i += 64) {
            const batch = [];
            for (const [k, text] of textEntries.slice(i, i + 64)) {
                if (cachedBytes + text.length > 24 * 1024 * 1024) break;
                cachedBytes += text.length;
                let p = MAIN[k] || k;
                const mime = PEMIME[(p.split('.').pop() || '').toLowerCase()] || (window.CP_FORMATS && CP_FORMATS.mimeOf(p)) || 'text/plain';
                // Vite serves the public folder from the root
                if (p.startsWith(pageDir + 'public/')) p = pageDir + p.slice(pageDir.length + 7);
                batch.push(cache.put(base + enc(p), new Response(text, {
                    headers: { 'Content-Type': mime, 'Cache-Control': 'no-store' } })));
            }
            await Promise.all(batch);
        }
        // prune old runs (keep only the last 3)
        const seen = new Set();
        const keys = await cache.keys();
        for (const req of keys) {
            const m = req.url.match(/__cp_preview__\/(r\d+-[a-z0-9]+)\//i);
            if (m) seen.add(m[1]);
        }
        const tokens = [...seen].sort().slice(0, -3);
        for (const req of keys) if (tokens.some(t => req.url.includes('/' + t + '/'))) cache.delete(req);
        frame.removeAttribute('srcdoc');
        frame.src = base + enc(pageName);
    } else {
        frame.removeAttribute('src');
        frame.srcdoc = fullCode;
    }
    document.getElementById('previewModal').classList.add('active');
    document.getElementById('statusText').textContent = 'Running ' + pageName + '...';
    setTimeout(() => document.getElementById('statusText').textContent = 'Ready', 1500);
}

window.addEventListener('message', event => {
    if (event.source === document.getElementById('previewFrame').contentWindow && event.data && consoleIcons[event.data.type]) {
        const args = event.data.args || [event.data.message || ''];
        addConsoleMessage(event.data.type, ...args, ...(event.data.line ? [errorPlace(event.data)] : []));
    }
});

// ===== LOADING SPINNER =====
let frameStarted = false, loadingTimer = 0;
function showLoading(busy) {
    clearTimeout(loadingTimer);
    const button = document.getElementById('btnRun');
    button.disabled = busy;
    button.querySelector('i').className = busy ? 'fas fa-spinner fa-spin' : 'fas fa-play';
    document.getElementById('previewLoading').hidden = !busy;
    // never stay stuck, for example when a package download hangs
    if (busy) loadingTimer = setTimeout(() => showLoading(false), 30000);
}
function previewLoaded() {
    document.getElementById('previewFrame').removeEventListener('load', previewLoaded);
    // a short wait so the app can draw its first screen
    clearTimeout(loadingTimer);
    loadingTimer = setTimeout(() => showLoading(false), 500);
}
async function runCode() {
    frameStarted = false;
    showLoading(true);
    try {
        await runCodeNow();
    } finally {
        if (!frameStarted) showLoading(false);
    }
}
document.getElementById('btnRun').addEventListener('click', runCode);
