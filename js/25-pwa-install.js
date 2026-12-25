// ===== PWA INSTALL =====
let deferredPrompt;
window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferredPrompt = e;
    document.getElementById('installPrompt').classList.add('show');
});
document.getElementById('installBtn').addEventListener('click', async () => {
    if (deferredPrompt) {
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        if (outcome === 'accepted') showNotification('🎉 App installed!');
        deferredPrompt = null;
        document.getElementById('installPrompt').classList.remove('show');
    }
});
document.getElementById('dismissInstall').addEventListener('click', () => {
    document.getElementById('installPrompt').classList.remove('show');
});
