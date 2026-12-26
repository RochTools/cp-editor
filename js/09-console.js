// ===== CONSOLE =====
const consoleIcons = { log:'fa-chevron-right', error:'fa-times-circle', warn:'fa-exclamation-triangle', info:'fa-info-circle', success:'fa-check-circle' };

function getTime() {
    return new Date().toLocaleTimeString('en',{hour12:false,hour:'2-digit',minute:'2-digit',second:'2-digit'});
}

function addConsoleMessage(type, ...args) {
    const line = document.createElement('div');
    line.className = `console-line ${type}`;
    line.dataset.type = type;

    const text = args.map(a => {
        if (typeof a === 'object') {
            try { return JSON.stringify(a, null, 2); }
            catch(e) { return String(a); }
        }
        return String(a);
    }).join(' ').slice(0, 4000);

    line.innerHTML = `<i class="fas ${consoleIcons[type] || 'fa-chevron-right'}"></i><span>${escapeHtml(text)}</span><span class="console-timestamp">${getTime()}</span>`;

    const output = document.getElementById('consoleOutput');
    while (output.children.length >= 300) output.removeChild(output.firstChild);
    output.appendChild(line);
    applyFilter();
    output.scrollTop = output.scrollHeight;
}

function escapeHtml(str) {
    return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

function applyFilter() {
    document.querySelectorAll('.console-line').forEach(line => {
        if (consoleFilter === 'all' || line.dataset.type === consoleFilter) {
            line.style.display = '';
        } else {
            line.style.display = 'none';
        }
    });
}

document.getElementById('btnConsole').addEventListener('click', () => {
    document.getElementById('consoleContainer').classList.toggle('open');
});
document.getElementById('closeConsole').addEventListener('click', () => {
    document.getElementById('consoleContainer').classList.remove('open');
});
document.getElementById('btnClearConsole').addEventListener('click', () => {
    document.getElementById('consoleOutput').innerHTML = '<div class="console-line info"><i class="fas fa-info-circle"></i><span>Cleared</span><span class="console-timestamp">'+getTime()+'</span></div>';
});
// Console filter buttons
document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        consoleFilter = btn.dataset.filter;
        applyFilter();
    });
});

// Console copy output
document.getElementById('btnConsoleCopy').addEventListener('click', () => {
    const lines = document.querySelectorAll('#consoleOutput .console-line span:first-of-type');
    const text = Array.from(lines).map(l => l.textContent).join('\n');
    navigator.clipboard.writeText(text).then(() => showNotification('📋 Console copied!'));
});

// Console input (live JS eval)
const consoleInput = document.getElementById('consoleInput');
consoleInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        const val = consoleInput.value.trim();
        if (!val) return;
        consoleHistory.unshift(val);
        historyIndex = -1;
        addConsoleMessage('log', '> ' + val);
        const win = document.getElementById('previewFrame').contentWindow;
        if (previewRunToken || document.getElementById('previewFrame').srcdoc) win.postMessage({ cpEval: val }, '*');
        else addConsoleMessage('warn', 'Press Run first');
        consoleInput.value = '';
    }
    if (e.key === 'ArrowUp') {
        historyIndex = Math.min(historyIndex + 1, consoleHistory.length - 1);
        consoleInput.value = consoleHistory[historyIndex] || '';
    }
    if (e.key === 'ArrowDown') {
        historyIndex = Math.max(historyIndex - 1, -1);
        consoleInput.value = historyIndex >= 0 ? consoleHistory[historyIndex] : '';
    }
});
document.getElementById('consoleRunBtn').addEventListener('click', () => {
    consoleInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
});

// the editor area changes height when the console or key row is shown or hidden
new ResizeObserver(() => editor.refresh()).observe(document.querySelector('.editor-container'));

// Console height setting (gear button), remembered on this device
(function () {
    const button = document.getElementById('btnConsoleSize');
    const panel = document.getElementById('consoleSize');
    const slider = document.getElementById('consoleHeight');
    const apply = value => {
        slider.value = value;
        document.getElementById('consoleHeightVal').textContent = slider.value + '%';
        document.documentElement.style.setProperty('--console-h', slider.value + 'vh');
    };
    const saved = localStorage.getItem('cp_console_h');
    if (saved) apply(saved);
    button.addEventListener('click', () => {
        panel.hidden = !panel.hidden;
        button.setAttribute('aria-expanded', String(!panel.hidden));
    });
    slider.addEventListener('input', () => {
        apply(slider.value);
        localStorage.setItem('cp_console_h', slider.value);
    });
})();
