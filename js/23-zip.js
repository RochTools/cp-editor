// ===== ZIP =====
function progressBox() {
    const back = document.createElement('div');
    back.className = 'dlg-back';
    back.innerHTML = '<div class="dlg"><h3></h3></div>';
    document.body.appendChild(back);
    return { set: text => back.querySelector('h3').textContent = text, close: () => back.remove() };
}
async function importZip(file) {
    if (!store) return;
    if (file.size > MAX_ZIP_BYTES) return showNotification('⚠️ ZIP is larger than 100 MB', 'warn');
    const zip = await JSZip.loadAsync(file);
    let entries = Object.values(zip.files).filter(e => !e.dir && !/(^|\/)(__MACOSX)(\/|$)|\.DS_Store$/.test(e.name));
    if (entries.length > 10000) return showNotification('⚠️ More than 10000 files in ZIP', 'warn');
    // remove all wrapper folders (folder inside folder)
    let strip = 0;
    while (entries.length) {
        const rest = entries[0].name.slice(strip);
        if (!rest.includes('/')) break;
        const dir = entries[0].name.slice(0, strip + rest.indexOf('/') + 1);
        if (!entries.every(e => e.name.startsWith(dir))) break;
        strip = dir.length;
    }
    // Essential web files first, then other text, then binary assets
    const priority = name => {
        const low = name.toLowerCase(), e = window.CP_FORMATS ? CP_FORMATS.ext(name) : '.' + low.split('.').pop();
        if (['index.html', 'style.css', 'script.js', 'package.json'].includes(low.split('/').pop())) return 0;
        if (['.html', '.htm', '.css', '.js', '.json', '.md'].includes(e)) return 1;
        if (window.CP_FORMATS && CP_FORMATS.isTextPath(name)) return 2;
        return 3;
    };
    entries.sort((a, b) => priority(a.name) - priority(b.name) || a.name.length - b.name.length);
    const files = {}, media = {}, folders = new Set(), skipped = [];
    let total = 0;
    const bar = progressBox();
    try {
    for (const [index, entry] of entries.entries()) {
        bar.set('Importing ' + (index + 1) + ' / ' + entries.length + (priority(entry.name) === 3 ? ' (assets)' : ' (files)'));
        if (index % 8 === 0) await new Promise(r => setTimeout(r)); // yield to keep UI alive
        const path = entry.name.slice(strip).replace(/^\/+/, '').replace(/[\\<>:"|?*#]/g, '_');
        if (path.split('/').includes('..')) { skipped.push(path + ' (unsafe path)'); continue; }
        const bytes = await entry.async('uint8array');
        total += bytes.length;
        if (total > MAX_PROJECT_BYTES) { skipped.push(path + ' (project 100 MB limit)'); continue; }
        if (bytes.length > MAX_FILE_BYTES) { skipped.push(path + ' (>20 MB)'); continue; }
        if (window.CP_FORMATS && CP_FORMATS.looksText(path, bytes)) {
            files[path] = new TextDecoder('utf-8').decode(bytes);
        } else {
            const mime = (window.CP_FORMATS && CP_FORMATS.mimeOf(path)) || 'application/octet-stream';
            media[path] = 'data:' + mime + ';base64,' + arrayToBase64(bytes);
        }
        const parts = path.split('/').slice(0, -1);
        parts.forEach((_, i) => folders.add(parts.slice(0, i + 1).join('/')));
    }
    } finally { bar.close(); }
    if (!Object.keys(files).length && !Object.keys(media).length) return showNotification('⚠️ No files could be imported', 'warn');
    const hidden = Object.values(MAIN).filter(p => !(p in files));
    await persist();
    const id = Date.now();
    store.projects.push({ id, name: file.name.replace(/\.zip$/i, ''), folders: [...folders], files, media, hidden });
    loadProject(id);
    viewId = id;
    changed();
    drawer(true);
    showNotification('📂 ' + Object.keys(files).length + ' text + ' + Object.keys(media).length + ' binary file(s) imported');
    if (skipped.length) await dialog({ title: skipped.length + ' files skipped', text: skipped.slice(0, 8).join(', ') });
}
document.getElementById('btnZipIn').addEventListener('click', () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.zip,application/zip';
    input.addEventListener('change', () => {
        if (input.files[0]) importZip(input.files[0]).catch(() => showNotification('❌ Could not open ZIP', 'error'));
    });
    input.click();
});
document.getElementById('btnZipOut').addEventListener('click', async () => {
    try {
        codeStorage[currentFile] = editor.getValue();
        await persist();
        const p = active(), zip = new JSZip();
        p.folders.forEach(f => zip.folder(f));
        Object.entries(p.files).forEach(([path, text]) => zip.file(path, text));
        Object.entries(p.media || {}).forEach(([path, data]) => zip.file(path, data.slice(data.indexOf(',') + 1), { base64: true }));
        const a = document.createElement('a');
        const bar = progressBox();
        try {
            a.href = URL.createObjectURL(await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', streamFiles: true },
                info => bar.set('Exporting ' + Math.round(info.percent) + '%')));
        } finally { bar.close(); }
        a.download = p.name.replace(/[\\/:*?"<>|]/g, '_') + '.zip';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 10000);
        showNotification('📦 ZIP ready');
    } catch (e) {
        showNotification('❌ Export failed', 'error');
    }
});
