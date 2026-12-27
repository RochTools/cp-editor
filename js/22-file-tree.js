const EMOJI_ICONS = { '✅':'check-circle', '❌':'times-circle', '⚠':'exclamation-triangle', '📋':'copy', '🗑':'trash',
    '✨':'magic', '✂':'cut', '💾':'save', '🎨':'palette', '♻':'recycle', '📥':'file-export', '📂':'folder-open', '📁':'folder',
    '📦':'file-archive', '🎉':'check', '🔄':'sync-alt', '📎':'paperclip', '📄':'file-alt', '🖼':'file-image', '🎵':'file-audio',
    '🎬':'file-video', '🔤':'font', '🧊':'cube', '🧠':'brain', '⚙':'cog', '✎':'pen', '✕':'times', '📕':'file-pdf', '➕':'plus' };
const EMOJI_AT_START = /^([\u{1F300}-\u{1FAFF}\u2600-\u27BF])\uFE0F?\s*/u;
// writes text into el, turning a leading emoji into a Font Awesome icon
function iconText(el, text, fallback) {
    const m = String(text).match(EMOJI_AT_START);
    el.textContent = '';
    if (m) {
        const i = document.createElement('i');
        i.className = 'fas fa-' + (EMOJI_ICONS[m[1]] || fallback || 'file');
        el.append(i, ' ');
    }
    el.append(m ? String(text).slice(m[0].length) : String(text));
}
function row(text, depth, onOpen, actions, on) {
    const div = document.createElement('div');
    div.className = 'tree-row' + (on ? ' on' : '');
    div.style.paddingLeft = (8 + depth * 14) + 'px';
    const label = document.createElement('span');
    iconText(label, text);
    label.addEventListener('click', onOpen);
    div.appendChild(label);
    actions.forEach(([icon, fn]) => {
        const b = document.createElement('button');
        if (icon.startsWith('+')) { b.append('+'); const i = document.createElement('i'); i.className = 'fas fa-' + (icon === '+📄' ? 'file' : 'paperclip'); b.append(i); }
        else iconText(b, icon);
        b.addEventListener('click', fn);
        div.appendChild(b);
    });
    document.getElementById('projectList').appendChild(div);
    return div;
}
// one tap runs single(), a second tap on the same file within 300 ms runs double()
let pendingTap = null;
function tapOrDouble(id, single, double) {
    if (pendingTap) {
        clearTimeout(pendingTap.timer);
        const same = pendingTap.id === id;
        pendingTap = null;
        if (same) return double();
    }
    pendingTap = { id, timer: setTimeout(() => { pendingTap = null; single(); }, 300) };
}
const expandedDirs = new Set();
const dirLimits = new Map();
function buildTreeIndex(p) {
    const children = new Map();
    const dirOf = path => path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : '';
    const add = (full, kind) => {
        const name = full.replace(/\/+$/, '').split('/').pop();
        const d = dirOf(full);
        if (!children.has(d)) children.set(d, []);
        children.get(d).push({ name, full, kind });
    };
    (p.folders || []).forEach(f => add(f.replace(/\/+$/, ''), 'folder'));
    Object.keys(p.media || {}).forEach(path => add(path, 'asset'));
    Object.keys(codeStorage).filter(k => codeStorage[k] || !(p.hidden || []).includes(MAIN[k]))
        .forEach(k => add(MAIN[k] || k, 'text'));
    children.forEach(list => list.sort((a, b) =>
        (a.kind === 'folder' ? 0 : 1) - (b.kind === 'folder' ? 0 : 1) || a.name.localeCompare(b.name)));
    return children;
}
let rootOpen = true;
function chevron(div, open) {
    const i = document.createElement('i');
    i.className = 'fas fa-chevron-' + (open ? 'down' : 'right') + ' chev';
    const label = div.querySelector('span');
    i.addEventListener('click', () => label.click());
    div.insertBefore(i, label);
}
// "+" menu of a folder (or of the project root)
function addMenu(folder) {
    const back = document.createElement('div');
    back.className = 'dlg-back';
    const box = document.createElement('div');
    box.className = 'dlg add-menu';
    [['folder-plus', 'Create folder', () => newEntry(folder, false)],
     ['file-medical', 'Create file', () => newEntry(folder, true)],
     ['upload', 'Upload file', () => addMedia(folder)]].forEach(([icon, text, fn]) => {
        const b = document.createElement('button');
        b.innerHTML = '<i class="fas fa-' + icon + '"></i><small>' + text + '</small>';
        b.addEventListener('click', () => {
            back.remove();
            if (folder) expandedDirs.add(folder.slice(0, -1));
            rootOpen = true;
            renderProjects();
            fn();
        });
        box.appendChild(b);
    });
    back.addEventListener('click', e => { if (e.target === back) back.remove(); });
    back.appendChild(box);
    document.body.appendChild(back);
}
function renderTreeDir(children, dir, depth, p) {
    const items = children.get(dir) || [];
    const limit = dirLimits.get(dir) || (dir === '' ? 120 : 80);
    items.slice(0, limit).forEach(item => {
        if (item.kind === 'folder') {
            const open = expandedDirs.has(item.full);
            const folderRow = row((open ? '📂 ' : '📁 ') + item.name, depth, () => {
                open ? expandedDirs.delete(item.full) : expandedDirs.add(item.full);
                renderProjects();
            }, [
                ['➕', () => addMenu(item.full + '/')],
                ['✕', async () => {
                    if (!await askConfirm('Delete folder?', item.full + ' and everything in it')) return;
                    Object.keys(codeStorage).filter(k => k.startsWith(item.full + '/')).forEach(k => { if (k === currentFile) openFile('html'); delete codeStorage[k]; delete docs[k]; });
                    Object.keys(p.media || {}).filter(k => k.startsWith(item.full + '/')).forEach(k => delete p.media[k]);
                    p.folders = p.folders.filter(x => x !== item.full + '/' && !x.startsWith(item.full + '/'));
                    expandedDirs.delete(item.full);
                    changed();
                }]
            ]);
            chevron(folderRow, open);
            if (open) renderTreeDir(children, item.full, depth + 1, p);
        } else if (item.kind === 'asset') {
            row((window.CP_FORMATS ? CP_FORMATS.iconOf(item.full) : '📎') + ' ' + item.name, depth, () => {
                if (window.CP_FORMATS && CP_FORMATS.isModel(item.full))
                    tapOrDouble(item.full, () => showNotification('Double tap to open the 3D viewer'), () => openModelTester(item.full));
                else showMedia(item.full);
            }, [
                ['✕', async () => {
                    if (!await askConfirm('Delete file?', item.full)) return;
                    delete p.media[item.full];
                    changed();
                }]
            ]);
        } else {
            const key = keyOf(item.full);
            row((window.CP_FORMATS ? CP_FORMATS.iconOf(item.full) : '📄') + ' ' + item.name, depth, () => {
                const edit = () => { openFile(key); drawer(false); };
                const view = window.CP_FORMATS && CP_FORMATS.isModel(item.full) ? () => openModelTester(item.full)
                    : isBloggerTheme(key) ? () => openBloggerViewer(key) : null;
                if (view) tapOrDouble(item.full, edit, view);
                else edit();
            }, MAIN[key] ? [] : [
                ['✕', async () => {
                    if (!await askConfirm('Delete file?', item.full)) return;
                    if (key === currentFile) openFile('html');
                    delete codeStorage[key];
                    delete docs[key];
                    changed();
                }]
            ], key === currentFile);
        }
    });
    if (items.length > limit) row('▸ Show ' + (items.length - limit) + ' more…', depth, () => {
        dirLimits.set(dir, limit + 120);
        renderProjects();
    }, []);
}
function renderProjects() {
    if (!store) return;
    if (viewId !== store.activeId) viewId = null;
    document.getElementById('menuProject').textContent = active().name;
    localStorage.setItem('cp_view', viewId || '');
    document.getElementById('projectList').innerHTML = '';
    // file and ZIP buttons belong to the All Projects list only
    ['btnImport', 'btnZipIn', 'btnZipOut'].forEach(id => document.getElementById(id).style.display = viewId ? 'none' : '');
    document.querySelector('.proj-head b').textContent = viewId ? 'Project' : 'Projects';
    if (!viewId) {
        store.projects.slice(0, 100).forEach(p => chevron(row('📁 ' + p.name, 0, () => {
            if (p.id !== store.activeId) { persist(); loadProject(p.id); }
            viewId = p.id;
            changed();
        }, [], p.id === store.activeId), false));
        return;
    }
    row('← All Projects', 0, () => { viewId = null; renderProjects(); }, []);
    // download the open project, under the New button
    const zip = document.createElement('button');
    zip.type = 'button';
    zip.className = 'btn tree-zip';
    zip.innerHTML = '<i class="fas fa-download"></i> ZIP';
    zip.title = 'Download this project as ZIP';
    zip.addEventListener('click', e => { e.stopPropagation(); document.getElementById('btnZipOut').click(); });
    document.getElementById('projectList').lastElementChild.appendChild(zip);
    const p = active();
    const rootRow = row((rootOpen ? '📂 ' : '📁 ') + p.name, 0, () => { rootOpen = !rootOpen; renderProjects(); }, [
        ['➕', () => addMenu('')],
        ['✎', async () => { const n = await askName('Rename project', p.name); if (n) { p.name = n; changed(); } }],
        ['✕', async () => {
            if (store.projects.length === 1) return showNotification('⚠️ Keep at least one project', 'warn');
            if (!await askConfirm('Delete project?', p.name)) return;
            persist();
            store.projects = store.projects.filter(x => x !== p);
            dbRun('readwrite', os => {
                os.delete('media:' + p.id);
                const cur = os.openCursor(IDBKeyRange.bound('media:' + p.id + ':', 'media:' + p.id + ';'));
                cur.onsuccess = () => { const c = cur.result; if (c) { c.delete(); c.continue(); } };
            }).catch(() => {});
            loadProject(store.projects[0].id);
            viewId = null;
            changed();
        }]
    ], true);
    chevron(rootRow, rootOpen);
    if (rootOpen) renderTreeDir(buildTreeIndex(p), '', 1, p);
}
document.getElementById('btnNewProject').addEventListener('click', newProject);
