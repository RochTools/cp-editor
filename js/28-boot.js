// ===== BOOT — محفوظ پروجیکٹ لوڈ کرو (ہمیشہ سب سے آخر میں) =====
dbRun('readonly', os => os.get('store')).then(saved => {
    if (saved) {
        return Promise.all(saved.projects.map(loadMedia)).then(() => { store = saved; loadProject(store.activeId); });
    }
    codeStorage[currentFile] = editor.getValue();
    store = { activeId: 1, projects: [{ id: 1, name: 'My Project', folders: [], files: {} }] };
    return persist();
}).catch(() => showNotification('❌ Could not open project storage', 'error'));
