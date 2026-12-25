// ===== MINI SELECTION TOOLBAR =====
const selToolbar = document.getElementById('selToolbar');

function showSelToolbar() {
    // header کی actual height لو تاکہ toolbar بالکل نیچے آئے
    const headerH = document.querySelector('.header').offsetHeight;
    selToolbar.style.top = (headerH + 4) + 'px';
    selToolbar.classList.add('show');
}

function hideSelToolbar() {
    selToolbar.classList.remove('show');
}

// ایک ہی event — فوری، ایک حرف select ہو تو بھی toolbar آئے
editor.on('cursorActivity', () => {
    const sel = editor.getSelection();
    if (!sel) hideSelToolbar();
});

// toolbar کے باہر کلک ہو تو چھپاؤ
document.addEventListener('mousedown', (e) => {
    if (!selToolbar.contains(e.target)) hideSelToolbar();
});
document.addEventListener('touchstart', (e) => {
    if (!selToolbar.contains(e.target)) hideSelToolbar();
}, { passive: true });
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') hideSelToolbar();
});

// ===== DOUBLE TAP =====
const cmWrap = editor.getWrapperElement();
let lastTap = { t: 0, x: 0, y: 0 }, tapStart = null;
function openAt(x, y) {
    const pos = editor.coordsChar({ left: x, top: y }, 'window');
    const word = editor.findWordAt(pos);
    editor.focus();
    editor.setSelection(word.anchor, word.head);
    setTimeout(showSelToolbar, 0);
}
cmWrap.addEventListener('touchstart', e => {
    tapStart = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
}, { passive: true });
cmWrap.addEventListener('touchend', e => {
    const p = e.changedTouches[0];
    if (!tapStart || Math.hypot(p.clientX - tapStart.x, p.clientY - tapStart.y) > 10) return;
    const now = Date.now();
    if (now - lastTap.t < 350 && Math.hypot(p.clientX - lastTap.x, p.clientY - lastTap.y) < 30) {
        e.preventDefault();
        openAt(p.clientX, p.clientY);
        lastTap.t = 0;
    } else {
        lastTap = { t: now, x: p.clientX, y: p.clientY };
    }
});
cmWrap.addEventListener('dblclick', e => openAt(e.clientX, e.clientY));
// block the phone's own long-press menu
cmWrap.addEventListener('contextmenu', e => { e.preventDefault(); e.stopPropagation(); }, true);

document.getElementById('tbPaste').addEventListener('click', () => {
    hideSelToolbar();
    if (!navigator.clipboard || !navigator.clipboard.readText) return showNotification('❌ Paste not supported', 'error');
    navigator.clipboard.readText()
        .then(text => { editor.replaceSelection(text); editor.focus(); })
        .catch(() => showNotification('❌ Allow clipboard access to paste', 'error'));
});

// ===== DRAG HANDLES =====
const handles = ['from', 'to'].map(side => {
    const h = document.createElement('div');
    h.className = 'sel-handle ' + side;
    document.body.appendChild(h);
    let fixed = null, dx = 0, dy = 0, last = null, timer = null;
    const extend = () => {
        if (!last) return;
        const box = cmWrap.getBoundingClientRect();
        const step = last.y > box.bottom - 30 ? 16 : last.y < box.top + 30 ? -16 : 0;
        if (step) editor.scrollTo(null, editor.getScrollInfo().top + step);
        const y = Math.max(box.top + 2, Math.min(box.bottom - 2, last.y));
        editor.setSelection(fixed, editor.coordsChar({ left: last.x, top: y }, 'window'), { scroll: false });
    };
    h.addEventListener('touchstart', e => {
        e.preventDefault();
        e.stopPropagation();
        fixed = editor.getCursor(side === 'from' ? 'to' : 'from');
        const c = editor.cursorCoords(editor.getCursor(side), 'window');
        dx = c.left - e.touches[0].clientX;
        dy = (c.top + c.bottom) / 2 - e.touches[0].clientY;
        last = null;
        timer = setInterval(extend, 80);
        hideSelToolbar();
    }, { passive: false });
    h.addEventListener('touchmove', e => {
        e.preventDefault();
        last = { x: e.touches[0].clientX + dx, y: e.touches[0].clientY + dy };
        extend();
    }, { passive: false });
    const end = () => {
        clearInterval(timer);
        if (editor.somethingSelected()) showSelToolbar();
    };
    h.addEventListener('touchend', end);
    h.addEventListener('touchcancel', end);
    return h;
});
function placeHandles() {
    const box = cmWrap.getBoundingClientRect();
    handles.forEach((h, i) => {
        h.style.display = 'none';
        if (!editor.somethingSelected()) return;
        const c = editor.cursorCoords(editor.getCursor(i ? 'to' : 'from'), 'window');
        if (c.bottom < box.top || c.bottom > box.bottom) return;
        h.style.left = c.left + 'px';
        h.style.top = c.bottom + 'px';
        h.style.display = 'block';
    });
}
['cursorActivity', 'scroll', 'update', 'swapDoc'].forEach(ev => editor.on(ev, () => requestAnimationFrame(placeHandles)));
window.addEventListener('resize', placeHandles);
