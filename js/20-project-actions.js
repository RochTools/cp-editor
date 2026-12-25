function dialog({ title, text = '', value = null, ok = 'OK', danger = false }) {
    return new Promise(resolve => {
        const back = document.createElement('div');
        back.className = 'dlg-back';
        back.innerHTML = '<div class="dlg" role="dialog" aria-modal="true"><h3></h3><p></p><input autocomplete="off" autocapitalize="off" spellcheck="false"><div class="dlg-actions"><button class="btn">Cancel</button><button class="btn dlg-ok"></button></div></div>';
        const input = back.querySelector('input');
        const [cancel, yes] = back.querySelectorAll('button');
        back.querySelector('h3').textContent = title;
        back.querySelector('p').textContent = text;
        yes.textContent = ok;
        if (danger) yes.classList.add('btn-danger');
        if (value === null) input.remove(); else input.value = value;
        const done = result => { back.remove(); resolve(result); };
        cancel.addEventListener('click', () => done(null));
        yes.addEventListener('click', () => done(value === null ? true : input.value));
        back.addEventListener('click', e => { if (e.target === back) done(null); });
        back.addEventListener('keydown', e => {
            if (e.key === 'Enter' && e.target === input) { e.preventDefault(); done(input.value); }
            if (e.key === 'Escape') done(null);
        });
        document.body.appendChild(back);
        if (value !== null) { input.focus(); input.select(); }
    });
}
const askConfirm = (title, text) => dialog({ title, text, ok: 'Delete', danger: true });
async function askName(title, old) {
    const answer = await dialog({ title, value: old || '' });
    const name = (answer || '').trim().replace(/^\/+|\/+$/g, '');
    if (name && (/\.\.|\/\/|[\\<>:"|?*#]/.test(name))) { showNotification('⚠️ Invalid name', 'warn'); return ''; }
    return name;
}
function changed() { renderFileTabs(); persist().catch(() => showNotification('❌ Save failed', 'error')); renderProjects(); }
async function newProject() {
    const name = await askName('New project');
    if (!name) return;
    persist();
    const id = Date.now();
    store.projects.push({ id, name, folders: [], files: { 'index.html': '<h1>' + escapeHtml(name) + '</h1>', 'style.css': '', 'script.js': '' } });
    loadProject(id);
    viewId = id;
    changed();
}
async function newEntry(folder, isFile) {
    const name = await askName(isFile ? 'File name (e.g. about.html)' : 'Folder name');
    if (!name) return;
    const path = folder + name;
    if (isFile && !/\.\w+$/.test(path)) return showNotification('⚠️ Add an extension, like .js', 'warn');
    const p = active();
    if (keyOf(path) in codeStorage || p.folders.includes(path)) return showNotification('⚠️ Already exists', 'warn');
    const parts = path.split('/');
    parts.slice(0, isFile ? -1 : parts.length).forEach((_, i) => {
        const dir = parts.slice(0, i + 1).join('/');
        if (!p.folders.includes(dir)) p.folders.push(dir);
    });
    if (isFile) { codeStorage[keyOf(path)] = ''; openFile(keyOf(path)); }
    changed();
}
function addMedia(folder) {
    const input = document.createElement('input');
    input.type = 'file';
    input.multiple = true;
    const p = active();
    input.addEventListener('change', async () => {
        p.media = p.media || {};
        let added = 0, skipped = [];
        for (const file of input.files) {
            if (file.size > MAX_FILE_BYTES) { skipped.push(file.name + ' (>20 MB)'); continue; }
            const used = projectBytes(p);
            if (used + file.size > MAX_PROJECT_BYTES) { skipped.push(file.name + ' (project 100 MB limit)'); continue; }
            const path = folder + file.name.replace(/[\\/<>:"'`()|?*#]/g, '_');
            if (p.media[path] || keyOf(path) in codeStorage) {
                if (!await dialog({ title: 'Replace file?', text: path, ok: 'Replace' })) continue;
                delete p.media[path]; delete codeStorage[keyOf(path)]; delete docs[keyOf(path)];
            }
            const bytes = new Uint8Array(await file.arrayBuffer());
            if (window.CP_FORMATS && CP_FORMATS.looksText(path, bytes)) {
                const text = new TextDecoder('utf-8').decode(bytes);
                codeStorage[keyOf(path)] = text;
                pushOpenTab(keyOf(path));
            } else {
                const mime = (window.CP_FORMATS && CP_FORMATS.mimeOf(path)) || 'application/octet-stream';
                p.media[path] = 'data:' + mime + ';base64,' + arrayToBase64(bytes);
            }
            added++;
        }
        changed();
        if (skipped.length) await dialog({ title: skipped.length + ' files skipped', text: skipped.slice(0, 8).join(', ') });
        else if (added) showNotification('📂 Added ' + added + ' file(s)');
    });
    input.click();
}
