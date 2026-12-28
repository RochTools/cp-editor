// ===== FILES =====
const MAIN = { html: 'index.html', css: 'style.css', js: 'script.js' };
const MAIN_MODES = { html: 'htmlmixed', css: 'css', js: 'javascript' };
// real TypeScript / JSX colours instead of plain JavaScript
const TYPED_MODES = {
    ts: { name: 'javascript', typescript: true },
    mts: { name: 'javascript', typescript: true },
    cts: { name: 'javascript', typescript: true },
    tsx: { name: 'jsx', base: { name: 'javascript', typescript: true } },
    jsx: { name: 'jsx', base: 'javascript' }
};
const modeOf = lang => {
    const typed = !MAIN[lang] && /\.(tsx|ts|mts|cts|jsx)$/i.exec(lang);
    if (typed) return TYPED_MODES[typed[1].toLowerCase()];
    if (MAIN[lang]) return window.CP_FORMATS ? CP_FORMATS.modeOf(MAIN[lang]) : MAIN_MODES[langOf(lang)];
    if (MAIN_MODES[lang]) return MAIN_MODES[lang];
    return window.CP_FORMATS ? CP_FORMATS.modeOf(lang) : 'text/plain';
};
const langOf = key => {
    if (MAIN[key]) return key;
    const e = (window.CP_FORMATS ? CP_FORMATS.ext(key) : '.' + key.split('.').pop().toLowerCase()).replace(/^\./, '');
    return ({ html: 'html', htm: 'html', svg: 'html', css: 'css', js: 'js', mjs: 'js', cjs: 'js', json: 'js' })[e] || e || 'text';
};
const assetPathOf = key => MAIN[key] || key;
const isStoredBinary = key => {
    const p = (typeof store !== 'undefined' && store) ? active() : null;
    return !!(p && p.media && Object.prototype.hasOwnProperty.call(p.media, assetPathOf(key)));
};
function arrayToBase64(bytes) {
    let bin = '';
    const step = 0x8000;
    for (let i = 0; i < bytes.length; i += step) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + step));
    return btoa(bin);
}
const MAX_FILE_BYTES = 20 * 1024 * 1024;      // per file: 20 MB
const MAX_PROJECT_BYTES = 100 * 1024 * 1024;  // per project (uncompressed): 100 MB
const MAX_ZIP_BYTES = 100 * 1024 * 1024;      // uploaded ZIP: 100 MB
function projectBytes(p) {
    let n = 0;
    Object.values(p.files || {}).forEach(v => { n += v.length; });
    Object.values(p.media || {}).forEach(v => { const i = v.indexOf(','); if (i >= 0) n += Math.ceil((v.length - i - 1) * 0.75); });
    return n;
}
let openTabs = []; // extra files that have their own tab
function pushOpenTab(key) {
    if (!MAIN[key] && !openTabs.includes(key)) {
        openTabs.push(key);
        if (openTabs.length > 12) {
            const victim = openTabs.find(k => !MAIN[k] && k !== key);
            if (victim) { openTabs = openTabs.filter(k => k !== victim); delete docs[victim]; }
        }
    }
}
function renderFileTabs() {
    const bar = document.querySelector('.tab-bar');
    bar.querySelectorAll('.file-tab').forEach(t => t.remove());
    openTabs = openTabs.filter(k => k in codeStorage);
    openTabs.forEach(key => {
        const tab = document.createElement('button');
        tab.className = 'tab-item file-tab' + (key === currentFile ? ' active' : '');
        tab.dataset.lang = key;
        const name = document.createElement('span');
        name.textContent = key.split('/').pop();
        const close = document.createElement('span');
        close.innerHTML = '<i class="fas fa-times"></i>';
        close.className = 'tab-close';
        close.addEventListener('click', e => {
            e.stopPropagation();
            openTabs = openTabs.filter(k => k !== key);
            if (key === currentFile) openFile('html'); else renderFileTabs();
        });
        tab.append(name, close);
        tab.addEventListener('click', () => openFile(key));
        bar.appendChild(tab);
        if (key === currentFile) tab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
}
function openFile(key) {
    if (isStoredBinary(key)) return showBinaryAsset(key);
    codeStorage[currentFile] = editor.getValue();
    currentFile = key;
    currentLang = langOf(key);
    if (currentLang === 'html') lastPage = key;
    if (!docs[key]) docs[key] = CodeMirror.Doc(codeStorage[key] || '', modeOf(key));
    pushOpenTab(key);
    renderFileTabs();
    document.querySelectorAll('.tab-item').forEach(t => t.classList.toggle('active', t.dataset.lang === key));
    clearSearchMarkers();
    searchMatches = [];
    if (editor.getDoc() !== docs[key]) editor.swapDoc(docs[key]);
    if (window.CodeMirror && CodeMirror.autoLoadMode) CodeMirror.autoLoadMode(editor, modeOf(key) || 'text/plain');
    updateStatusBar();
}
document.querySelectorAll('.tab-item').forEach(tab => tab.addEventListener('click', () => openFile(tab.dataset.lang)));
