// ===== SETTINGS =====
document.getElementById('btnSettings').addEventListener('click', () => {
    document.getElementById('settingsPanel').classList.add('open');
    document.getElementById('settingsBackdrop').classList.add('show');
});
document.getElementById('closeSettings').addEventListener('click', closeSettings);
document.getElementById('settingsBackdrop').addEventListener('click', closeSettings);
function closeSettings() {
    document.getElementById('settingsPanel').classList.remove('open');
    document.getElementById('settingsBackdrop').classList.remove('show');
}

// Font size
document.getElementById('fontIncrease').addEventListener('click', () => {
    fontSize = Math.min(fontSize + 1, 24);
    document.querySelector('.CodeMirror').style.fontSize = fontSize + 'px';
    document.getElementById('fontSizeVal').textContent = fontSize;
    localStorage.setItem('cp_fontSize', fontSize);
    editor.refresh();
});
document.getElementById('fontDecrease').addEventListener('click', () => {
    fontSize = Math.max(fontSize - 1, 10);
    document.querySelector('.CodeMirror').style.fontSize = fontSize + 'px';
    document.getElementById('fontSizeVal').textContent = fontSize;
    localStorage.setItem('cp_fontSize', fontSize);
    editor.refresh();
});

// Toggles
function makeToggle(id, option, key) {
    const el = document.getElementById(id);
    const saved = localStorage.getItem('cp_' + key);
    const isOn = saved !== null ? saved === 'true' : el.classList.contains('on');
    el.classList.toggle('on', isOn);
    if (option) editor.setOption(option, isOn);
    if (id === 'toggleAutoRun') autoRun = isOn;
    el.addEventListener('click', () => {
        el.classList.toggle('on');
        const val = el.classList.contains('on');
        localStorage.setItem('cp_' + key, val);
        if (option) editor.setOption(option, val);
        if (id === 'toggleAutoRun') autoRun = val;
    });
}
makeToggle('toggleWrap', 'lineWrapping', 'wrap');
makeToggle('toggleLines', 'lineNumbers', 'lines');
makeToggle('toggleIndent', 'smartIndent', 'indent');
makeToggle('toggleBrackets', 'autoCloseBrackets', 'brackets');
makeToggle('toggleAutoRun', null, 'autorun');

// Themes
document.querySelectorAll('.theme-option').forEach(opt => {
    opt.addEventListener('click', () => {
        document.querySelectorAll('.theme-option').forEach(o => o.classList.remove('active'));
        opt.classList.add('active');
        editor.setOption('theme', opt.dataset.theme);
        localStorage.setItem('cp_theme', opt.dataset.theme);
        showNotification('🎨 Theme changed!');
    });
});

// Reset code
document.getElementById('btnResetCode').addEventListener('click', async () => {
    if (await dialog({ title: 'Reset to default code?', ok: 'Reset', danger: true })) {
        Object.assign(codeStorage, JSON.parse(JSON.stringify(defaultCode)));
        Object.keys(docs).forEach(k => docs[k].setValue(codeStorage[k]));
        localStorage.removeItem('cp_code');
        showNotification('♻️ Reset done!');
    }
});

// Export HTML
document.getElementById('btnExport').addEventListener('click', () => {
    codeStorage[currentFile] = editor.getValue();
    const built = buildProject();
    const full = `<!DOCTYPE html>\n<html><head>\n<meta charset="UTF-8">\n<style>${built.css}</style>\n</head>\n<body>${built.html}\n<script>${built.js}<\/script>\n</body></html>`;
    const whole = !built.css.trim() && !built.js.trim() && /<html[\s>]/i.test(built.html);
    const blob = new Blob([whole ? built.html : full], { type: 'text/html' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'code-playground-export.html';
    a.click();
    showNotification('📥 Exported!');
});
