// ===== PREVIEW =====
document.getElementById('btnClose').addEventListener('click', () => {
    document.getElementById('previewModal').classList.remove('active');
});

// Closing must also stop the running project (loops, audio)
document.getElementById('btnClose').addEventListener('click', () => {
    const frame = document.getElementById('previewFrame');
    frame.removeAttribute('srcdoc');
    frame.src = 'about:blank';
    previewRunToken = '';
});
// Styled replacement for confirm(), used before switching to Full mode
function askFullMode(message) {
    return new Promise(resolve => {
        if (document.querySelector('.fm-back')) return resolve(false);
        const back = document.createElement('div');
        back.className = 'fm-back';
        back.innerHTML = '<div class="fm-card" role="alertdialog" aria-modal="true" aria-labelledby="fmTitle" aria-describedby="fmText">' +
            '<div class="fm-icon"><i class="fas fa-exclamation-triangle"></i></div>' +
            '<h3 id="fmTitle">Enable Full mode?</h3><p id="fmText"></p>' +
            '<div class="fm-note"><i class="fas fa-shield-alt"></i> Only turn this on for code you wrote or trust.</div>' +
            '<div class="fm-actions"><button type="button" class="fm-cancel">Cancel</button>' +
            '<button type="button" class="fm-ok">Enable Full mode</button></div></div>';
        back.querySelector('p').textContent = message;
        const close = answer => { back.remove(); resolve(answer); };
        back.querySelector('.fm-cancel').addEventListener('click', () => close(false));
        back.querySelector('.fm-ok').addEventListener('click', () => close(true));
        back.addEventListener('click', e => { if (e.target === back) close(false); });
        back.addEventListener('keydown', e => { if (e.key === 'Escape') close(false); });
        document.body.appendChild(back);
        back.querySelector('.fm-cancel').focus();
    });
}
document.getElementById('previewMode').addEventListener('click', async () => {
    const p = active();
    if (!p.trusted && !await askFullMode("This project's code will be able to read and delete all projects saved in the editor.")) return;
    p.trusted = !p.trusted;
    persist().then(runCode);
});

// Console inside preview: the same panel is moved in and out
const consolePanel = document.getElementById('consoleContainer');
const consoleHome = consolePanel.parentElement;
const previewConsoleBtn = document.getElementById('previewConsole');
function showPreviewConsole(on) {
    (on ? document.getElementById('previewModal') : consoleHome).appendChild(consolePanel);
    consolePanel.classList.toggle('open', on);
    previewConsoleBtn.style.background = on ? 'var(--primary)' : '';
}
previewConsoleBtn.addEventListener('click', () => showPreviewConsole(consolePanel.parentElement === consoleHome));
document.getElementById('closeConsole').addEventListener('click', () => showPreviewConsole(false));
document.getElementById('btnClose').addEventListener('click', () => {
    if (consolePanel.parentElement !== consoleHome) {
        showPreviewConsole(false);
        consolePanel.classList.add('open');
    }
});
new MutationObserver(() => {
    const n = document.querySelectorAll('#consoleOutput .console-line.error').length;
    document.getElementById('previewErrors').textContent = n || '';
}).observe(document.getElementById('consoleOutput'), { childList: true });

const previewSize = document.getElementById('previewSize');
let previewRotated = false;
function fitPreview() {
    const frame = document.getElementById('previewFrame');
    const box = frame.parentElement;
    if (previewSize.value === 'full') { frame.style.cssText = ''; return; }
    let [w, h] = previewSize.value.split('x').map(Number);
    if (previewRotated) [w, h] = [h, w];
    const scale = Math.min(1, box.clientWidth / w, box.clientHeight / h);
    frame.style.width = w + 'px';
    frame.style.height = h + 'px';
    frame.style.transform = `scale(${scale})`;
    frame.style.left = (box.clientWidth - w * scale) / 2 + 'px';
    frame.style.top = '0px';
}
previewSize.addEventListener('change', () => { previewRotated = false; fitPreview(); });
document.getElementById('previewRotate').addEventListener('click', () => { previewRotated = !previewRotated; fitPreview(); });
window.addEventListener('resize', fitPreview);
// styled size picker, built from the hidden <select>
const sizeBtn = document.getElementById('sizeBtn');
const sizeSheet = document.createElement('div');
sizeSheet.className = 'size-sheet';
sizeSheet.innerHTML = '<div class="size-list"></div>';
const sizeList = sizeSheet.firstChild;
[...previewSize.children].forEach(node => {
    if (node.tagName === 'OPTGROUP') {
        const head = document.createElement('h4');
        head.textContent = node.label;
        sizeList.appendChild(head);
    }
    (node.tagName === 'OPTGROUP' ? [...node.children] : [node]).forEach(option => {
        const [name, dims] = option.textContent.split(' · ');
        const item = document.createElement('button');
        item.dataset.value = option.value;
        item.innerHTML = '<span></span><small></small>';
        item.firstChild.textContent = name;
        item.lastChild.textContent = dims || '';
        item.addEventListener('click', () => {
            previewSize.value = option.value;
            previewSize.dispatchEvent(new Event('change'));
            sizeBtn.querySelector('span').textContent = option.textContent;
            sizeSheet.classList.remove('show');
        });
        sizeList.appendChild(item);
    });
});
document.getElementById('previewModal').appendChild(sizeSheet);
sizeBtn.addEventListener('click', () => {
    sizeList.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.value === previewSize.value));
    sizeSheet.classList.add('show');
});
sizeSheet.addEventListener('click', e => { if (e.target === sizeSheet) sizeSheet.classList.remove('show'); });

new ResizeObserver(fitPreview).observe(document.getElementById('previewFrame').parentElement);
