// ===== IMPORT =====
const importInput = document.getElementById('importInput');
document.getElementById('btnImport').addEventListener('click', () => importInput.click());
importInput.addEventListener('change', async () => {
    const files = [...importInput.files];
    importInput.value = '';
    if (!files.length || !store) return;
    const p = active();
    p.media = p.media || {};
    let textCount = 0, binCount = 0;
    const skipped = [];
    const bar = progressBox();
    let firstTextPath = null;
    let used = projectBytes(p);
    try {
        for (const [i, file] of files.entries()) {
            bar.set('Importing ' + (i + 1) + ' / ' + files.length + ' — ' + file.name);
            if (i % 5 === 0) await new Promise(r => setTimeout(r));
            if (file.size > MAX_FILE_BYTES) { skipped.push(file.name + ' (>20 MB)'); continue; }
            if (used + file.size > MAX_PROJECT_BYTES) { skipped.push(file.name + ' (project 100 MB limit)'); continue; }
            used += file.size;
            const path = (file.webkitRelativePath || file.name).replace(/^\/+/, '').replace(/[\\<>:"|?*#]/g, '_');
            if (path.split('/').includes('..')) { skipped.push(path + ' (unsafe path)'); continue; }
            const bytes = new Uint8Array(await file.arrayBuffer());
            const parts = path.split('/').slice(0, -1);
            parts.forEach((_, j) => {
                const d = parts.slice(0, j + 1).join('/');
                if (!p.folders.includes(d)) p.folders.push(d);
            });
            const key = keyOf(path);
            if (window.CP_FORMATS && CP_FORMATS.looksText(path, bytes)) {
                codeStorage[key] = new TextDecoder('utf-8').decode(bytes);
                pushOpenTab(key);
                if (!firstTextPath && !MAIN[key]) firstTextPath = key;
                textCount++;
            } else {
                const mime = (window.CP_FORMATS && CP_FORMATS.mimeOf(path)) || 'application/octet-stream';
                p.media[path] = 'data:' + mime + ';base64,' + arrayToBase64(bytes);
                binCount++;
            }
        }
    } finally { bar.close(); }
    if (firstTextPath) openFile(firstTextPath);
    changed();
    showNotification('📂 Imported ' + textCount + ' text + ' + binCount + ' binary file(s)' + (skipped.length ? ' • ' + skipped.length + ' skipped' : ''));
    if (skipped.length) await dialog({ title: skipped.length + ' files skipped', text: skipped.slice(0, 8).join(', ') });
});
