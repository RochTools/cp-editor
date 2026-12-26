// ===== MENU + KEY ROW =====
const moreMenu = document.getElementById('moreMenu');
const drawerBack = document.getElementById('drawerBack');
function drawer(on) {
    moreMenu.classList.toggle('show', on);
    drawerBack.classList.toggle('show', on);
    if (on) renderProjects();
}
document.getElementById('btnMenu').addEventListener('click', () => drawer(true));
drawerBack.addEventListener('click', () => drawer(false));
document.getElementById('menuClose').addEventListener('click', () => drawer(false));
document.querySelector('.menu-grid').addEventListener('click', e => { if (e.target.closest('button')) drawer(false); });
[['fa-undo', 'undo'], ['fa-redo', 'redo']].forEach(([icon, action]) => {
    const b = document.createElement('button');
    b.innerHTML = '<i class="fas ' + icon + '"></i>';
    b.title = action;
    b.addEventListener('pointerdown', e => e.preventDefault());
    b.addEventListener('click', () => editor[action]());
    document.getElementById('keyRow').appendChild(b);
});
['Tab','<','>','/','{','}','(',')','[',']',';','=','"',"'",':','.','!'].forEach(k => {
    const b = document.createElement('button');
    b.textContent = k;
    b.addEventListener('pointerdown', e => e.preventDefault());
    b.addEventListener('click', () => editor.replaceSelection(k === 'Tab' ? '  ' : k, 'end'));
    document.getElementById('keyRow').appendChild(b);
});
