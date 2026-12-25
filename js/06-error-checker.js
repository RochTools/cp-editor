// ===== LIVE ERROR CHECKER =====
let problems = [];
function checkCode(text) {
    problems = [];
    if (text.length > 500 * 1024) return []; // skip lint on huge files to avoid freezing
    if (typeof JSHINT === 'undefined' || !['js', 'html'].includes(currentLang)) return [];
    let source = text;
    if (currentLang === 'html') {
        // keep only inline script code; blank out the rest so positions stay the same
        const chars = text.replace(/[^\n]/g, ' ').split('');
        const re = /(<script\b([^>]*)>)([\s\S]*?)<\/script>/gi;
        let m;
        while ((m = re.exec(text))) {
            if (/\bsrc\s*=|\btype\s*=\s*["'](?!text\/javascript)/i.test(m[2])) continue;
            const start = m.index + m[1].length;
            chars.splice(start, m[3].length, ...m[3].split(''));
        }
        source = chars.join('');
    }
    JSHINT(source, { esversion: 11, browser: true, devel: true, undef: true, asi: true, expr: true, maxerr: 100 });
    problems = (JSHINT.errors || []).filter(Boolean).map(e => {
        const line = e.line - 1, ch = Math.max(e.character - 1, 0);
        return {
            from: CodeMirror.Pos(line, ch),
            to: CodeMirror.Pos(line, ch + 1),
            message: e.reason,
            severity: e.code && e.code[0] === 'E' || e.code === 'W117' ? 'error' : 'warning'
        };
    });
    return problems;
}
function showProblemCount() {
    const el = document.getElementById('statusProblems');
    el.innerHTML = problems.length ? '<i class="fas fa-ban"></i> ' + problems.length : '';
}
editor.setOption('lint', { getAnnotations: checkCode, onUpdateLinting: showProblemCount, delay: 600 });
editor.on('swapDoc', () => { problems = []; showProblemCount(); setTimeout(() => editor.performLint(), 0); });
function explain(list) {
    showNotification(list.map(p => 'Line ' + (p.from.line + 1) + ': ' + p.message).join('\n'), 'warn');
}
editor.on('gutterClick', (cm, line) => {
    const here = problems.filter(p => p.from.line === line);
    if (here.length) explain(here);
});
// tap the counter to jump to the next problem
document.getElementById('statusProblems').addEventListener('click', () => {
    if (!problems.length) return;
    const sorted = [...problems].sort((a, b) => a.from.line - b.from.line);
    const next = sorted.find(p => p.from.line > editor.getCursor().line) || sorted[0];
    editor.setCursor(next.from);
    editor.scrollIntoView(next.from, 100);
    explain([next]);
});
