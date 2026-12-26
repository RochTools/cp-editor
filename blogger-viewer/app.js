// ===== UI: فائل کھولنا، منظر بدلنا =====
const runMode = location.hash === '#run'; // ایڈیٹر کے Run بٹن سے: صرف ویب سائٹ، کوئی بٹن نہیں
// ٹیمپلیٹ کی اپنی localStorage (زبان، ڈارک موڈ، فونٹ سائز) یاد رکھو
// (sessionStorage صرف اسی نشست تک، جیسے اصلی ویب سائٹ میں)
const themeStore = { local: {}, session: {} };
try {
    themeStore.local = JSON.parse(localStorage.getItem('bv_store')) || {};
    themeStore.session = JSON.parse(sessionStorage.getItem('bv_store')) || {};
} catch (e) {}
// بلاگ کا نام: خود لکھا ہوا، ورنہ ٹیمپلیٹ کے blogspot پتے سے
function blogName() {
    let saved = '';
    try { saved = localStorage.getItem('bv_name') || ''; } catch (e) {}
    const found = themeSource.match(/https?:\/\/([a-z0-9-]+)\.blogspot\./i);
    if (saved) return saved;
    if (!found || found[1].toLowerCase() === MOCK.blog.title.toLowerCase()) return found ? MOCK.blog.title : '';
    return found[1][0].toUpperCase() + found[1].slice(1);
}
let themeSource = ''; // empty until a template is opened
let currentView = { type: 'home', url: '' };

function show() {
    if (!themeSource) return;
    const frame = document.getElementById('preview');
    const noteBtn = document.getElementById('noteBtn');
    const notes = document.getElementById('notes');
    let result;
    try {
        result = renderTheme(themeSource, currentView, blogName(), themeStore);
    } catch (err) {
        result = { html: '<h3 style="font-family:sans-serif;padding:16px">Template error</h3>', notes: [err.message] };
        notes.hidden = false;
    }
    frame.srcdoc = result.html;
    notes.textContent = result.notes.join('\n');
    noteBtn.hidden = !result.notes.length;
    noteBtn.textContent = '⚠ ' + result.notes.length;
    if (!result.notes.length) notes.hidden = true;
    if (runMode) result.notes.forEach(n => window.parent.postMessage({ type: 'warn', args: [n] }, '*'));
    document.querySelectorAll('.view').forEach(b => b.classList.toggle('on', b.dataset.view === currentView.type));
}

document.querySelectorAll('.view').forEach(b => b.addEventListener('click', () => {
    currentView = { type: b.dataset.view, url: '' };
    show();
}));
document.getElementById('nameBtn').addEventListener('click', () => {
    const name = prompt('بلاگ کا نام (خالی چھوڑیں تو خودکار)', blogName());
    if (name === null) return;
    try { localStorage.setItem('bv_name', name.trim()); } catch (e) {}
    show();
});
document.getElementById('noteBtn').addEventListener('click', () => {
    const notes = document.getElementById('notes');
    notes.hidden = !notes.hidden;
});
document.getElementById('file').addEventListener('change', async e => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    themeSource = await file.text();
    currentView = { type: 'home', url: '' };
    show();
});
// preview کے اندر لنک دبانے پر
window.addEventListener('message', e => {
    if (e.source !== document.getElementById('preview').contentWindow) return;
    if (e.data && e.data.bvStore) {
        Object.assign(themeStore, e.data.bvStore);
        try {
            localStorage.setItem('bv_store', JSON.stringify(themeStore.local));
            sessionStorage.setItem('bv_store', JSON.stringify(themeStore.session));
        } catch (err) {}
        return;
    }
    if (e.data && e.data.bvLog) {
        if (window.parent !== window) window.parent.postMessage({ type: e.data.bvLog.type, args: [e.data.bvLog.text] }, '*');
        return;
    }
    const url = e.data && e.data.bvLink;
    if (typeof url !== 'string') return;
    if (url.startsWith('/post/')) currentView = { type: 'post', url };
    else if (url.startsWith('/p/')) currentView = { type: 'page', url };
    else if (url === '/') currentView = { type: 'home', url: '' };
    else return;
    show();
});
// ایڈیٹر کے اندر کھلا ہو تو ٹیمپلیٹ ایڈیٹر بھیجتا ہے
if (window.parent !== window) {
    document.querySelector('label[for="file"]').hidden = true;
    if (runMode) document.querySelector('header').hidden = true;
    window.addEventListener('message', e => {
        if (e.source !== window.parent || e.origin !== location.origin || !e.data || typeof e.data.cpTheme !== 'string') return;
        themeSource = e.data.cpTheme;
        show();
    });
    window.parent.postMessage({ bvReady: true }, '*');
} else show();
