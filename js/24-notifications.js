// ===== NOTIFICATIONS =====
function showNotification(msg, type = 'success') {
    const existing = document.querySelector('.notification');
    if (existing) existing.remove();
    const notif = document.createElement('div');
    notif.className = 'notification' + (type !== 'success' ? ' ' + type : '');
    const span = document.createElement('span');
    span.style.whiteSpace = 'pre-line';
    iconText(span, msg, 'info-circle');
    notif.appendChild(span);
    document.body.appendChild(notif);
    setTimeout(() => { notif.style.animation = 'none'; notif.style.opacity = '0'; notif.style.transition = 'opacity 0.3s'; setTimeout(() => notif.remove(), 300); }, 2500);
}
