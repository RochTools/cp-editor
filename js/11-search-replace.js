// ===== SEARCH / REPLACE — LIVE JUMP & HIGHLIGHT =====
let searchMatches   = [];   // سب matches کی positions
let searchCurrent   = -1;   // ابھی کون سا active ہے
let searchMarkers   = [];   // CodeMirror text markers
let activeMarker    = null; // current highlighted marker

function clearSearchMarkers() {
    searchMarkers.forEach(m => { try { m.clear(); } catch(e){} });
    searchMarkers = [];
    if (activeMarker) { try { activeMarker.clear(); } catch(e){} activeMarker = null; }
}

function buildMatches(query) {
    clearSearchMarkers();
    searchMatches = [];
    if (!query) {
        document.getElementById('searchInfo').textContent = '';
        document.getElementById('searchInfo').className = 'search-info';
        return;
    }

    const content  = editor.getValue();
    const escaped  = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex    = new RegExp(escaped, 'gi');
    let match;

    // سب matches ڈھونڈو اور mark کرو (پیلا رنگ)
    while ((match = regex.exec(content)) !== null) {
        const from = editor.posFromIndex(match.index);
        const to   = editor.posFromIndex(match.index + match[0].length);
        searchMatches.push({ from, to });

        const marker = editor.markText(from, to, {
            className: 'cm-searching',
            title: 'match'
        });
        searchMarkers.push(marker);
    }

    const info = document.getElementById('searchInfo');
    if (searchMatches.length === 0) {
        info.textContent = '0 found';
        info.className   = 'search-info notfound';
    } else {
        info.className = 'search-info found';
    }
}

function highlightCurrent() {
    // پہلے پرانا active marker ہٹاؤ
    if (activeMarker) { try { activeMarker.clear(); } catch(e){} activeMarker = null; }
    if (searchMatches.length === 0) return;

    const { from, to } = searchMatches[searchCurrent];

    // سبز active marker لگاؤ
    activeMarker = editor.markText(from, to, {
        className: 'search-match-active',
        title: 'current'
    });

    // صرف scroll کرو — cursor یا selection نہ ہلاؤ
    editor.scrollIntoView({ from, to }, 120);

    // search input کا focus واپس دو تاکہ typing جاری رہے
    document.getElementById('searchInput').focus();

    // counter update کرو
    const info = document.getElementById('searchInfo');
    info.textContent = `${searchCurrent + 1} / ${searchMatches.length}`;
    info.className = 'search-info found';
}

function searchNext() {
    if (searchMatches.length === 0) return;
    searchCurrent = (searchCurrent + 1) % searchMatches.length;
    highlightCurrent();
}

function searchPrev() {
    if (searchMatches.length === 0) return;
    searchCurrent = (searchCurrent - 1 + searchMatches.length) % searchMatches.length;
    highlightCurrent();
}

function toggleSearch() {
    const bar = document.getElementById('searchBar');
    bar.classList.toggle('show');
    if (bar.classList.contains('show')) {
        document.getElementById('searchInput').focus();
        document.getElementById('searchInput').select();
    } else {
        clearSearchMarkers();
        searchMatches = [];
        searchCurrent = -1;
        document.getElementById('searchInfo').textContent = '';
    }
}

// Live search — ہر حرف type ہونے پر
document.getElementById('searchInput').addEventListener('input', function() {
    const query = this.value.trim();
    buildMatches(query);
    if (searchMatches.length > 0) {
        searchCurrent = 0;
        highlightCurrent();
    } else {
        searchCurrent = -1;
    }
});

// Enter = اگلا match
document.getElementById('searchInput').addEventListener('keydown', function(e) {
    if (e.key === 'Enter') {
        e.preventDefault();
        if (e.shiftKey) searchPrev(); else searchNext();
    }
    if (e.key === 'Escape') {
        toggleSearch();
    }
});

document.getElementById('btnNext').addEventListener('click', searchNext);
document.getElementById('btnPrev').addEventListener('click', searchPrev);

document.getElementById('btnSearch').addEventListener('click', toggleSearch);
document.getElementById('btnCloseSearch').addEventListener('click', () => {
    document.getElementById('searchBar').classList.remove('show');
    clearSearchMarkers();
    searchMatches = [];
    searchCurrent = -1;
    document.getElementById('searchInfo').textContent = '';
});

// Replace current match
document.getElementById('btnReplace').addEventListener('click', () => {
    const search  = document.getElementById('searchInput').value;
    const replace = document.getElementById('replaceInput').value;
    if (!search || searchMatches.length === 0) return;
    const { from, to } = searchMatches[searchCurrent];
    editor.replaceRange(replace, from, to);
    // دوبارہ search کرو updated content میں
    buildMatches(search);
    if (searchMatches.length > 0) {
        searchCurrent = Math.min(searchCurrent, searchMatches.length - 1);
        highlightCurrent();
    }
    showNotification('✅ Replaced 1 occurrence');
});

// Replace all
document.getElementById('btnReplaceAll').addEventListener('click', () => {
    const search  = document.getElementById('searchInput').value;
    const replace = document.getElementById('replaceInput').value;
    if (!search) return;
    const count   = searchMatches.length;
    if (count === 0) { showNotification('⚠️ Nothing to replace', 'warn'); return; }
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    editor.setValue(editor.getValue().replace(new RegExp(escaped, 'g'), replace));
    clearSearchMarkers();
    searchMatches  = [];
    searchCurrent  = -1;
    document.getElementById('searchInfo').textContent = '';
    showNotification(`✅ Replaced ${count} occurrences`);
});
