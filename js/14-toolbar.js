// ===== TOOLBAR BUTTONS =====
document.getElementById('tbSelectAll').addEventListener('click', () => {
    const lastLine = editor.lastLine();
    const lastCh   = editor.getLine(lastLine).length;
    editor.setSelection({ line: 0, ch: 0 }, { line: lastLine, ch: lastCh });
    editor.focus();
    showSelToolbar();
    showNotification('✅ All selected!');
});

document.getElementById('tbCut').addEventListener('click', () => {
    const sel = editor.getSelection();
    if (!sel) return;
    navigator.clipboard.writeText(sel).then(() => {
        editor.replaceSelection('');
        showNotification(`✂️ Cut ${sel.length} chars!`);
    });
    hideSelToolbar();
});

document.getElementById('tbCopy').addEventListener('click', () => {
    const sel = editor.getSelection();
    if (!sel) return;
    navigator.clipboard.writeText(sel).then(() => {
        showNotification(`📋 Copied ${sel.length} chars!`);
    });
    hideSelToolbar();
});

document.getElementById('tbDelete').addEventListener('click', () => {
    hideSelToolbar();
    showDeleteConfirm('selected');
});

// ===== SAVE =====
function saveCode() {
    codeStorage[currentFile] = editor.getValue();
    persist().then(() => showNotification('💾 Saved!')).catch(() => showNotification('❌ Save failed', 'error'));
}
document.getElementById('btnSave').addEventListener('click', saveCode);

// ===== DUPLICATE LINE =====
function duplicateLine(cm) {
    const cursor = cm.getCursor();
    const line = cm.getLine(cursor.line);
    cm.replaceRange('\n' + line, { line: cursor.line, ch: line.length });
    cm.setCursor({ line: cursor.line + 1, ch: cursor.ch });
}

// ===== TOGGLE COMMENT =====
function toggleComment(cm) {
    const cursor = cm.getCursor();
    const line = cm.getLine(cursor.line);
    const trimmed = line.trimStart();
    const spaces = line.length - trimmed.length;
    const indent = line.substring(0, spaces);
    let newLine;
    if (currentLang === 'html') {
        newLine = trimmed.startsWith('<!--') ? indent + trimmed.replace(/^<!--\s?/, '').replace(/\s?-->$/, '') : indent + '<!-- ' + trimmed + ' -->';
    } else if (currentLang === 'css') {
        newLine = trimmed.startsWith('/*') ? indent + trimmed.replace(/^\/\*\s?/, '').replace(/\s?\*\/$/, '') : indent + '/* ' + trimmed + ' */';
    } else {
        newLine = trimmed.startsWith('//') ? indent + trimmed.replace(/^\/\/\s?/, '') : indent + '// ' + trimmed;
    }
    cm.replaceRange(newLine, { line: cursor.line, ch: 0 }, { line: cursor.line, ch: line.length });
}
