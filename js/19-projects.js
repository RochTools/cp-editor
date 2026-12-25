// ===== PROJECTS =====
let store = null;
let viewId = Number(localStorage.getItem('cp_view')) || null; // null = list of project names, otherwise the one project being viewed
const dbReady = new Promise((res, rej) => {
    const r = indexedDB.open('codeplay', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
});
function dbRun(mode, fn) {
    return dbReady.then(db => new Promise((res, rej) => {
        const tx = db.transaction('kv', mode);
        let req;
        try { req = fn(tx.objectStore('kv')); } catch (err) { rej(err); return; }
        tx.oncomplete = () => res(req && 'result' in req ? req.result : undefined);
        tx.onerror = () => rej(tx.error);
    }));
}
const active = () => store.projects.find(p => p.id === store.activeId);
const keyOf = path => Object.keys(MAIN).find(k => MAIN[k] === path) || path;
const savedMedia = new Map(); // project id -> what is already on disk
const MEDIA_CHUNK_CHARS = 2 * 1024 * 1024;
function mediaChunksOf(entries) {
    const chunks = [];
    let cur = {}, size = 0;
    for (const [k, v] of entries) {
        if (size && size + v.length > MEDIA_CHUNK_CHARS) { chunks.push(cur); cur = {}; size = 0; }
        cur[k] = v; size += v.length;
    }
    if (Object.keys(cur).length) chunks.push(cur);
    return chunks;
}
function saveMedia(p) {
    const now = Object.entries(p.media || {});
    const old = savedMedia.get(p.id) || [];
    if (now.length === old.length && now.every(([k, v], i) => old[i][0] === k && old[i][1] === v)) return Promise.resolve();
    savedMedia.set(p.id, now);
    const prefix = 'media:' + p.id;
    const chunks = mediaChunksOf(now);
    p.mediaChunks = chunks.length;
    return dbRun('readwrite', os => {
        const cur = os.openCursor(IDBKeyRange.bound(prefix + ':', prefix + ';'));
        cur.onsuccess = () => { const c = cur.result; if (c) { c.delete(); c.continue(); } };
        chunks.forEach((ch, i) => os.put(ch, prefix + ':' + i));
    }).catch(e => { savedMedia.delete(p.id); throw e; });
}
function loadMedia(p) {
    const prefix = 'media:' + p.id;
    const n = p.mediaChunks || 0;
    if (!n) return dbRun('readonly', os => os.get(prefix)).then(media => {
        if (media) { p.media = media; savedMedia.set(p.id, Object.entries(media)); }
    });
    p.media = {};
    const jobs = [];
    for (let i = 0; i < n; i++) jobs.push(dbRun('readonly', os => os.get(prefix + ':' + i)).then(ch => {
        if (ch) Object.assign(p.media, ch);
    }));
    return Promise.all(jobs).then(() => savedMedia.set(p.id, Object.entries(p.media)));
}
function persist() {
    if (!store) return Promise.resolve();
    const files = {};
    const hidden = active().hidden || [];
    Object.keys(codeStorage).forEach(k => {
        if (!codeStorage[k] && hidden.includes(MAIN[k])) return;
        files[MAIN[k] || k] = codeStorage[k];
    });
    active().files = files;
    const jobs = store.projects.map(saveMedia);
    jobs.push(dbRun('readwrite', os => os.put({ ...store, projects: store.projects.map(({ media, ...rest }) => rest) }, 'store')));
    return Promise.all(jobs);
}
function loadProject(id) {
    openTabs = [];
    store.activeId = id;
    Object.keys(codeStorage).forEach(k => delete codeStorage[k]);
    Object.keys(docs).forEach(k => delete docs[k]);
    Object.entries(active().files).forEach(([path, text]) => codeStorage[keyOf(path)] = text);
    Object.keys(MAIN).forEach(k => codeStorage[k] = codeStorage[k] || '');
    Object.keys(MAIN).forEach(k => docs[k] = CodeMirror.Doc(codeStorage[k] || '', modeOf(k)));
    currentFile = 'html';
    currentLang = 'html';
    lastPage = 'html';
    renderFileTabs();
    editor.swapDoc(docs.html);
    document.querySelectorAll('.tab-item').forEach(t => t.classList.toggle('active', t.dataset.lang === 'html'));
    updateStatusBar();
    const first = mainPage();
    if (first !== 'html') openFile(first);
}
