// ===== TYPESCRIPT / JSX: live syntax errors and Format =====
const TYPED_FILE = /\.(tsx|ts|mts|cts|jsx)$/i;
const typedLoader = key => {
    const match = !MAIN[key] && TYPED_FILE.exec(key);
    if (!match) return '';
    const ext = match[1].toLowerCase();
    return ext === 'mts' || ext === 'cts' ? 'ts' : ext;
};

let lintWorker = null, lintId = 0;
const lintWaiting = new Map();
function syntaxErrors(code, loader) {
    if (!lintWorker) {
        lintWorker = new Worker('./js/ts-lint.worker.js');
        lintWorker.onmessage = ({ data }) => { lintWaiting.get(data.id)?.(data.errors); lintWaiting.delete(data.id); };
        lintWorker.onerror = () => {
            lintWaiting.forEach(done => done([]));
            lintWaiting.clear();
            lintWorker.terminate();
            lintWorker = null;
        };
    }
    return new Promise(done => {
        lintWaiting.set(++lintId, done);
        lintWorker.postMessage({ id: lintId, code, loader });
    });
}

function lintAny(text, update) {
    const loader = typedLoader(currentFile);
    if (!loader || text.length > 500 * 1024) return update(checkCode(text));
    syntaxErrors(text, loader).then(errors => {
        problems = errors.map(e => ({
            from: CodeMirror.Pos(e.line, e.ch), to: CodeMirror.Pos(e.line, e.ch + 1),
            message: e.message, severity: 'error'
        }));
        update(problems);
    });
}
editor.setOption('lint', { getAnnotations: lintAny, async: true, onUpdateLinting: showProblemCount, delay: 600 });

// Prettier understands TypeScript and JSX. It is downloaded on first use.
const PRETTIER = 'https://cdn.jsdelivr.net/npm/prettier@3.6.2/';
let prettierLoading = null;
function loadPrettier() {
    const add = file => new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = PRETTIER + file;
        script.onload = resolve;
        script.onerror = () => { script.remove(); reject(new Error('Internet is needed to load the formatter')); };
        document.head.appendChild(script);
    });
    if (!prettierLoading) {
        prettierLoading = Promise.all(['standalone.js', 'plugins/estree.js', 'plugins/typescript.js', 'plugins/babel.js'].map(add))
            .catch(error => { prettierLoading = null; throw error; });
    }
    return prettierLoading;
}

async function formatTyped() {
    const doc = editor.getDoc(), code = doc.getValue();
    try {
        await loadPrettier();
        const result = await prettier.formatWithCursor(code, {
            parser: typedLoader(currentFile) === 'jsx' ? 'babel' : 'typescript',
            plugins: [prettierPlugins.estree, prettierPlugins.typescript, prettierPlugins.babel],
            cursorOffset: doc.indexFromPos(doc.getCursor()),
            singleQuote: true
        });
        // the user may have typed or changed files while it was working
        if (editor.getDoc() !== doc || doc.getValue() !== code) return;
        doc.setValue(result.formatted);
        doc.setCursor(doc.posFromIndex(result.cursorOffset));
        showNotification('✨ Code formatted!');
    } catch (error) {
        showNotification('❌ Format failed: ' + String(error.message || error).split('\n')[0], 'error');
    }
}
