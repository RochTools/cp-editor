// ===== FORMAT CODE =====
function formatCode() {
    let val = editor.getValue();
    try {
        const fn = { html: html_beautify, css: css_beautify, js: js_beautify }[currentLang];
        editor.setValue(fn(val, { indent_size: 2 }));
        showNotification('✨ Code formatted!');
    } catch(e) {
        showNotification('❌ Format failed', 'error');
    }
}
document.getElementById('btnFormat').addEventListener('click', formatCode);

// ===== SMART COPY (selected یا پورا) =====
function smartCopy() {
    const selected = editor.getSelection();
    const textToCopy = selected.length > 0 ? selected : editor.getValue();
    const label = selected.length > 0 ? `📋 Copied ${selected.length} chars!` : '📋 All code copied!';
    navigator.clipboard.writeText(textToCopy)
        .then(() => showNotification(label))
        .catch(() => showNotification('❌ Copy failed', 'error'));
}
document.getElementById('btnCopy').addEventListener('click', smartCopy);

// ===== DELETE ALL with confirm =====
let deleteMode = 'all'; // 'all' or 'selected'

function showDeleteConfirm(mode) {
    deleteMode = mode;
    const title = document.getElementById('deleteTitle');
    const msg = document.getElementById('deleteMsg');
    if (mode === 'selected') {
        const sel = editor.getSelection();
        if (!sel) { showNotification('⚠️ Nothing selected!', 'warn'); return; }
        title.textContent = 'DELETE SELECTED?';
        msg.innerHTML = `${sel.length} characters will be deleted.<br>Are you sure?`;
    } else {
        title.textContent = 'DELETE ALL CODE?';
        msg.innerHTML = `All code in this tab will be deleted.<br>Are you sure?`;
    }
    document.getElementById('deleteConfirm').classList.add('show');
}

document.getElementById('btnDeleteAll').addEventListener('click', () => showDeleteConfirm('all'));

document.getElementById('delCancel').addEventListener('click', () => {
    document.getElementById('deleteConfirm').classList.remove('show');
});

document.getElementById('delConfirm').addEventListener('click', () => {
    if (deleteMode === 'selected') {
        editor.replaceSelection('');
        showNotification('🗑️ Selection deleted!');
    } else {
        editor.setValue('');
        codeStorage[currentFile] = '';
        showNotification('🗑️ All code deleted!');
    }
    document.getElementById('deleteConfirm').classList.remove('show');
    updateStatusBar();
});

document.getElementById('deleteConfirm').addEventListener('click', (e) => {
    if (e.target === document.getElementById('deleteConfirm')) {
        document.getElementById('deleteConfirm').classList.remove('show');
    }
});
