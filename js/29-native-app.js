// ===== ANDROID APP (Capacitor) =====
// Does nothing in a normal browser.
(function () {
    const cap = window.Capacitor;
    if (!cap || !cap.isNativePlatform || !cap.isNativePlatform()) return;
    const { App, Filesystem, Share } = cap.Plugins;

    // A WebView ignores <a download>, so save the file and open the share sheet.
    const toBase64 = blob => new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result.slice(reader.result.indexOf(',') + 1));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(blob);
    });
    async function saveFile(href, name) {
        try {
            const data = await toBase64(await (await fetch(href)).blob());
            const file = await Filesystem.writeFile({ path: name.replace(/[\\/:*?"<>|]/g, '_'), data, directory: 'CACHE' });
            await Share.share({ title: name, files: [file.uri] });
        } catch (error) {
            if (!/cancel/i.test(error && error.message)) showNotification('❌ Could not save the file', 'error');
        }
    }
    const realClick = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () {
        if (this.download && /^(blob:|data:)/.test(this.href)) return saveFile(this.href, this.download);
        return realClick.call(this);
    };

    // Back button closes what is open; on the editor itself it minimizes the app.
    App.addListener('backButton', () => {
        const dialogs = document.querySelectorAll('.fm-back, .dlg-back');
        if (dialogs.length) return dialogs[dialogs.length - 1].click();
        const open = selector => document.querySelector(selector);
        if (open('.size-sheet.show')) return open('.size-sheet').classList.remove('show');
        if (open('#previewModal.active')) return open('#btnClose').click();
        if (open('#moreMenu.show')) return drawer(false);
        if (open('#consoleContainer.open')) return open('#closeConsole').click();
        App.minimizeApp();
    });
})();
