// ===== STORAGE =====
function loadSaved() {
    try {
        const saved = localStorage.getItem('cp_code');
        if (!saved) return { ...defaultCode };
        const data = JSON.parse(saved);
        data.html = (data.html || '').replace(/\n?<div class="security-overlay" id="securityOverlay"[\s\S]*?id="securityClose2"[\s\S]*?<\/div>\s*<\/div>\s*<\/div>/, '');
        return data;
    } catch(e) { return { ...defaultCode }; }
}

const codeStorage = loadSaved();
let currentLang = 'html';
let currentFile = 'html';
let fontSize = parseInt(localStorage.getItem('cp_fontSize') || '14');
let autoRun = false;
let autoRunTimer = null;
let consoleFilter = 'all';
let consoleHistory = [];
let historyIndex = -1;
