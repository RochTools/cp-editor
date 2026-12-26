// ===== preview کے اندر چلنے والا حصہ: نقلی بلاگ فیڈ، storage، لنک =====
// یہ function متن بن کر ٹیمپلیٹ کے <head> میں سب سے پہلے لگتا ہے
function previewShim(posts, saved) {
    window.BLOG_CMT_createIframe = function () {}; // بلاگر کا comment فارم پریویو میں نہیں ہوتا
    // sandbox میں localStorage نہیں ملتا: ویور اسے سنبھال کر رکھتا ہے
    ['localStorage', 'sessionStorage'].forEach(function (name) {
        var keep = name === 'localStorage';
        var data = keep ? saved.local : saved.session;
        var sync = function () { parent.postMessage({ bvStore: saved }, '*'); };
        Object.defineProperty(window, name, { configurable: true, value: {
            getItem: function (k) { return Object.prototype.hasOwnProperty.call(data, k) ? data[k] : null; },
            setItem: function (k, v) { data[k] = String(v); sync(); },
            removeItem: function (k) { delete data[k]; sync(); },
            clear: function () { Object.keys(data).forEach(function (k) { delete data[k]; }); sync(); }
        } });
    });
    // ٹیمپلیٹ کے console اور errors ایڈیٹر کے کنسول تک
    var send = function (type, args) {
        parent.postMessage({ bvLog: { type: type, text: Array.prototype.map.call(args, String).join(' ').slice(0, 2000) } }, '*');
    };
    ['log', 'info', 'warn', 'error'].forEach(function (type) {
        var real = console[type];
        console[type] = function () { send(type, arguments); real.apply(console, arguments); };
    });
    window.addEventListener('error', function (e) { if (e.message) send('error', [e.message]); });
    // /feeds/posts/… کی جگہ نمونے کے مضامین
    var realFetch = window.fetch;
    window.fetch = function (input, options) {
        var url = String((input && input.url) || input);
        if (url.indexOf('/feeds/') === -1) return realFetch.call(window, input, options);
        var label = (url.match(/\/-\/([^/?]+)/) || [])[1];
        var max = Number((url.match(/max-results=(\d+)/) || [])[1]) || posts.length;
        var list = posts.filter(function (p) {
            return !label || p.labels.some(function (l) { return l.name.toLowerCase() === decodeURIComponent(label).toLowerCase(); });
        });
        if (!list.length) list = posts; // یہ لیبل نمونے میں نہیں تو سب دکھاؤ
        var entry = list.slice(0, max).map(function (p) {
            return { title: { $t: p.title }, summary: { $t: p.snippet }, content: { $t: p.body }, published: { $t: p.timestamp },
                link: [{ rel: 'alternate', href: p.url }], category: p.labels.map(function (l) { return { term: l.name }; }),
                media$thumbnail: { url: p.featuredImage }, author: [{ name: { $t: p.author.name } }] };
        });
        return Promise.resolve(new Response(JSON.stringify({ feed: { entry: entry } }), { headers: { 'Content-Type': 'application/json' } }));
    };
    document.addEventListener('click', function (e) {
        var a = e.target.closest && e.target.closest('a');
        if (!a) return;
        var href = a.getAttribute('href') || '';
        if (href.charAt(0) === '#') return;
        e.preventDefault();
        // اپنے بلاگ کے پورے پتے کو /p/… بنا دو
        parent.postMessage({ bvLink: href.replace(/^https?:\/\/[^/]+\.blogspot\.[a-z.]+/i, '') || '/' }, '*');
    });
}
