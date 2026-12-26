function dataUrlToBlobUrl(data) {
    const comma = data.indexOf(',');
    const mime = data.slice(5, comma);
    const bin = atob(data.slice(comma + 1));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return URL.createObjectURL(new Blob([bytes], { type: mime }));
}
async function showMedia(path) {
    if (window.CP_FORMATS && CP_FORMATS.isModel(path)) return openModelTester(path);
    const data = active().media[path];
    if (!data) return;
    const mime = (window.CP_FORMATS ? CP_FORMATS.mimeOf(path) : '') || 'application/octet-stream';
    const name = path.split('/').pop();
    const kb = Math.round((data.length - data.indexOf(',') - 1) * 0.75 / 1024);
    const isImage = mime.startsWith('image/');
    const isAudio = mime.startsWith('audio/');
    const isVideo = mime.startsWith('video/');
    const isPDF = mime === 'application/pdf';
    const note = isImage || isAudio || isVideo || isPDF
        ? mime + ' • ' + kb + ' KB'
        : mime + ' • ' + kb + ' KB — Binary asset: preserved as-is and included in ZIP export.';
    const answer = dialog({ title: name, text: note, ok: 'Download' });
    const body = document.querySelector('.dlg p');
    let el = null, objectUrl = null;
    if (isImage) { el = document.createElement('img'); el.src = data; }
    else if (isAudio) { el = document.createElement('audio'); el.src = data; el.controls = true; }
    else if (isVideo || isPDF) {
        objectUrl = dataUrlToBlobUrl(data);
        el = document.createElement(isVideo ? 'video' : 'iframe');
        el.src = objectUrl;
        if (isVideo) el.controls = true;
    }
    if (el) {
        el.style.cssText = 'display:block;width:100%;max-height:35vh;object-fit:contain;margin-top:12px;border-radius:6px';
        body.after(el);
    }
    const ok = await answer;
    if (objectUrl) setTimeout(() => URL.revokeObjectURL(objectUrl), 60000);
    if (ok) { const a = document.createElement('a'); a.href = data; a.download = name; a.click(); }
}
function showBinaryAsset(key) {
    showMedia(assetPathOf(key));
}

async function openModelTester(path) {
    const p = active();
    let bytesPromise = null;
    if (p.media && Object.prototype.hasOwnProperty.call(p.media, path)) {
        bytesPromise = fetch(p.media[path]).then(r => r.arrayBuffer());
    } else if (p.files && Object.prototype.hasOwnProperty.call(p.files, path)) {
        bytesPromise = Promise.resolve(new TextEncoder().encode(p.files[path]).buffer);
    } else if (keyOf(path) in codeStorage) {
        bytesPromise = Promise.resolve(new TextEncoder().encode(codeStorage[keyOf(path)]).buffer);
    }
    if (!bytesPromise) return showNotification('⚠️ Model not found: ' + path, 'warn');
    try {
        const buffer = await bytesPromise;
        showModelModal(path, buffer);
    } catch (e) {
        showNotification('❌ Could not read model', 'error');
    }
}
function showModelModal(path, buffer) {
    const name = path.split('/').pop();
    const original = new Blob([buffer]);
    const back = document.createElement('div');
    back.className = 'dlg-back model-back';
    back.innerHTML = '<div class="model-modal"><div class="model-modal-head"><span style="display:flex;gap:8px">'
        + '<button class="model-icon" id="modelDownload" title="Download" aria-label="Download"><i class="fas fa-download"></i></button>'
        + '<button class="model-icon" id="modelAdd" title="Open another model" aria-label="Open another model"><i class="fas fa-plus"></i></button></span>'
        + '<button class="model-icon" id="modelClose" title="Close" aria-label="Close"><i class="fas fa-times"></i></button></div>'
        + '<iframe title="3D Model Tester" src="./model-tester.html"></iframe></div>';
    document.body.appendChild(back);
    const iframe = back.querySelector('iframe');
    let sent = false;
    let picked = null; // model opened with the + button (Download follows it)
    iframe.addEventListener('load', () => {
        const input = iframe.contentDocument.getElementById('fileInput');
        input.addEventListener('change', () => { picked = input.files[0] || picked; }, true);
    });
    back.querySelector('#modelAdd').addEventListener('click', () => iframe.contentDocument?.getElementById('fileInput')?.click());
    const send = () => {
        if (sent || !iframe.contentWindow) return;
        sent = true;
        iframe.contentWindow.postMessage({ cpModel: { name, buffer } }, '*', [buffer]);
    };
    iframe.addEventListener('load', () => setTimeout(send, 250));
    const onMsg = e => { if (e.data && e.data.cpModelTesterReady) send(); };
    window.addEventListener('message', onMsg);
    const close = () => { window.removeEventListener('message', onMsg); back.remove(); };
    back.querySelector('#modelClose').addEventListener('click', close);
    back.querySelector('#modelDownload').addEventListener('click', () => {
        const p = active();
        const data = !picked && p.media && p.media[path];
        const a = document.createElement('a');
        if (data) a.href = data;
        else { a.href = URL.createObjectURL(picked || new Blob([original], { type: CP_FORMATS.mimeOf(path) })); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
        a.download = picked ? picked.name : name; a.click();
    });
    back.addEventListener('click', e => { if (e.target === back) close(); });
}

// ===== BLOGGER TEMPLATE VIEWER (.xml) =====
function isBloggerTheme(key) {
    return /\.xml$/i.test(key) && /<b:skin|xmlns:b=/.test(codeStorage[key] || '');
}
function openBloggerViewer(key) {
    const name = key.split('/').pop();
    const back = document.createElement('div');
    back.className = 'dlg-back model-back';
    back.innerHTML = '<div class="model-modal"><div class="model-modal-head"><span style="display:flex;gap:8px">'
        + '<button class="model-icon" data-act="download" title="Download" aria-label="Download"><i class="fas fa-download"></i></button>'
        + '<button class="model-icon" data-act="run" title="Full screen" aria-label="Full screen"><i class="fas fa-play"></i></button>'
        + '<button class="model-icon" data-act="edit" title="Edit code" aria-label="Edit code"><i class="fas fa-code"></i></button></span>'
        + '<button class="model-icon" data-act="close" title="Close" aria-label="Close"><i class="fas fa-times"></i></button></div>'
        + '<iframe title="Blogger Template Viewer" src="./blogger-viewer/index.html"></iframe></div>';
    document.body.appendChild(back);
    const iframe = back.querySelector('iframe');
    const onMsg = e => {
        if (e.source !== iframe.contentWindow || !e.data || !e.data.bvReady) return;
        iframe.contentWindow.postMessage({ cpTheme: codeStorage[key] || '' }, location.origin);
    };
    window.addEventListener('message', onMsg);
    const close = () => { window.removeEventListener('message', onMsg); back.remove(); };
    back.querySelector('[data-act="close"]').addEventListener('click', close);
    back.querySelector('[data-act="run"]').addEventListener('click', () => { close(); openFile(key); drawer(false); runCode(); });
    back.querySelector('[data-act="edit"]').addEventListener('click', () => { close(); openFile(key); drawer(false); });
    back.querySelector('[data-act="download"]').addEventListener('click', () => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([codeStorage[key] || ''], { type: 'application/xml' }));
        a.download = name; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    });
}

// Run button: ٹیمپلیٹ کو عام ویب سائٹ کی طرح پریویو سکرین (سائز، گھمانا، کنسول) میں چلاؤ
let bloggerRunKey = null;
function runBloggerPreview(key) {
    bloggerRunKey = key;
    previewRunToken = '';
    const output = document.getElementById('consoleOutput');
    output.innerHTML = '';
    const frame = document.getElementById('previewFrame');
    // ویور ہمارا اپنا صفحہ ہے؛ ٹیمپلیٹ اس کے اندر ایک الگ بند sandbox میں چلتا ہے
    frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-modals');
    frame.removeAttribute('srcdoc');
    frame.src = './blogger-viewer/index.html#run';
    document.getElementById('previewModal').classList.add('active');
    fitPreview();
}
window.addEventListener('message', e => {
    if (e.source !== document.getElementById('previewFrame').contentWindow || !e.data || !e.data.bvReady) return;
    e.source.postMessage({ cpTheme: codeStorage[bloggerRunKey] || '' }, location.origin);
});
