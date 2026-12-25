// ===== EDITOR INIT =====
CodeMirror.modeURL = 'https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.2/mode/%N/%N.min.js';
const editor = CodeMirror.fromTextArea(document.getElementById('codeArea'), {
    mode: 'htmlmixed',
    theme: localStorage.getItem('cp_theme') || 'dracula',
    lineNumbers: true,
    inputStyle: 'textarea',
    lineWrapping: true,
    indentUnit: 2,
    tabSize: 2,
    styleActiveLine: true,
    matchBrackets: true,
    autoCloseBrackets: true,
    autoCloseTags: true,
    foldGutter: true,
    gutters: ['CodeMirror-lint-markers', 'CodeMirror-linenumbers', 'CodeMirror-foldgutter'],
    extraKeys: {
        "Ctrl-Space": "autocomplete",
        "Ctrl-Enter": () => runCode(),
        "Ctrl-S": () => saveCode(),
        "Ctrl-F": () => toggleSearch(),
        "Ctrl-D": (cm) => duplicateLine(cm),
        "Ctrl-/": (cm) => toggleComment(cm),
        "Ctrl-Z": "undo",
        "Ctrl-Y": "redo",
        "Tab": (cm) => {
            if (cm.somethingSelected()) cm.indentSelection("add");
            else cm.replaceSelection("  ", "end");
        }
    },
    hintOptions: { completeSingle: false, closeOnUnfocus: true, alignWithWord: true }
});

editor.setSize(null, null);
document.querySelector('.CodeMirror').style.fontSize = fontSize + 'px';
document.getElementById('fontSizeVal').textContent = fontSize;
const docs = {
    html: CodeMirror.Doc(codeStorage.html, 'htmlmixed'),
    css: CodeMirror.Doc(codeStorage.css, 'css'),
    js: CodeMirror.Doc(codeStorage.js, 'javascript')
};
editor.swapDoc(docs.html);

let saveTimer = null;
function autoSave() { persist(); }
window.addEventListener('pagehide', autoSave);

// Update status bar
editor.on('change', () => {
    codeStorage[currentFile] = editor.getValue();
    updateStatusBar();
    clearTimeout(saveTimer);
    saveTimer = setTimeout(autoSave, 800);
    if (autoRun) {
        clearTimeout(autoRunTimer);
        autoRunTimer = setTimeout(runCode, 1200);
    }
});

editor.on('cursorActivity', () => {
    const cursor = editor.getCursor();
    document.getElementById('statusCursor').textContent = `Ln ${cursor.line+1}, Col ${cursor.ch+1}`;
});

function updateStatusBar() {
    const val = editor.getValue();
    document.getElementById('statusChars').textContent = val.length + ' chars';
    document.getElementById('statusLines').textContent = editor.lineCount() + ' lines';
    document.getElementById('statusLang').textContent = MAIN[currentFile] ? currentLang.toUpperCase() : currentFile.split('/').pop();
}

// Auto-close tags
editor.on('beforeChange', function(cm, change) {
    if (change.origin === '+input' && change.text[0] === '>') {
        const pos = change.from;
        const line = cm.getLine(pos.line);
        const before = line.substring(0, pos.ch);
        const tagMatch = before.match(/<(\w+)(?:\s+[^>]*)?$/);
        if (tagMatch) {
            const tagName = tagMatch[1];
            const selfClosing = ['img','br','hr','input','meta','link','area','base','col','embed','source','track','wbr'];
            if (!selfClosing.includes(tagName.toLowerCase())) {
                setTimeout(() => {
                    const cur = cm.getCursor();
                    cm.replaceRange('</' + tagName + '>', cur);
                    cm.setCursor(cur);
                }, 0);
            }
        }
    }
});

// Autocomplete on type
editor.on('inputRead', (cm, change) => {
    if (!cm.state.completionActive && change.text[0] && /[a-zA-Z<.]/.test(change.text[0])) {
        CodeMirror.commands.autocomplete(cm, null, { completeSingle: false });
    }
});
