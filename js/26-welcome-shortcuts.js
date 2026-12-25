// ===== WELCOME MESSAGE =====
setTimeout(() => {
    addConsoleMessage('info', 'Code Playground PRO ready!');
    addConsoleMessage('log', 'Shortcuts: Ctrl+Enter=Run | Ctrl+S=Save | Ctrl+F=Search | Ctrl+/=Comment | Ctrl+D=Duplicate');
    updateStatusBar();
}, 500);

// Keyboard shortcut: Ctrl+Enter
document.addEventListener('keydown', e => {
    if (e.defaultPrevented) return;
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); runCode(); }
    if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); saveCode(); }
    if ((e.ctrlKey || e.metaKey) && e.key === 'f') { e.preventDefault(); toggleSearch(); }
});
