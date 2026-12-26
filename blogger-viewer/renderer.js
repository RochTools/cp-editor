// ===== Blogger XML → HTML =====
const SVG_NS = 'http://www.w3.org/2000/svg';

function parseTheme(xml) {
    const box = document.createElement('textarea');
    let src = xml.replace(/^\uFEFF/, '')
        .replace(/<\?xml[^>]*\?>/, '')
        .replace(/<!DOCTYPE[^>]*>/i, '')
        // HTML entities (&nbsp; &rarr; …) XML میں نہیں ہوتیں
        .replace(/<!\[CDATA\[[\s\S]*?\]\]>|&(?!(?:amp|lt|gt|quot|apos);)([a-zA-Z]+\d*);/g, (m, name) => {
            if (!name) return m;
            box.innerHTML = m;
            return box.value === m ? '&amp;' + name + ';' : '&#' + box.value.codePointAt(0) + ';';
        });
    const ns = { b: 'urn:b', data: 'urn:data', expr: 'urn:expr' };
    src = src.replace(/<html\b([^>]*)>/i, (m, attrs) => '<html' + attrs +
        Object.entries(ns).filter(([p]) => !attrs.includes('xmlns:' + p + '=')).map(([p, u]) => ` xmlns:${p}="${u}"`).join('') + '>');
    const doc = new DOMParser().parseFromString(src, 'application/xml');
    const bad = doc.querySelector('parsererror');
    if (bad) throw new Error('XML غلط ہے: ' + bad.textContent.slice(0, 300));
    return doc;
}

function makeContext(view, blogName, menu) {
    const withAliases = p => ({ ...p, featuredImage: p.featuredImage, firstImageUrl: p.featuredImage, thumbnailUrl: p.featuredImage,
        numberOfComments: p.numComments, allowNewComments: true, commentFormIframeSrc: '', cmtfpIframe: '', appRpcRelayPath: '',
        comments: (p.comments || []).map(c => ({ ...c, authorUrl: '#', url: '#' })), snippets: { short: p.snippet, long: p.snippet }, dateHeader: p.date });
    let posts = MOCK.posts.map(withAliases);
    let page = null;
    if (view.type === 'post') posts = [posts.find(p => p.url === view.url) || posts[0]];
    if (view.type === 'page') {
        // مینو کا صفحہ ہو تو اسی کا نام دکھاؤ
        const item = menu.find(l => l.href.endsWith(view.url));
        page = MOCK.pages.find(p => p.url === view.url) || (view.url && item ? { ...MOCK.pages[0], title: item.title, url: view.url } : MOCK.pages[0]);
        posts = [withAliases({ ...page, date: '', labels: [], comments: [], numComments: 0 })];
    }
    const pageType = { home: 'index', post: 'item', page: 'static_page' }[view.type];
    const name = blogName || MOCK.blog.title;
    const title = view.type === 'home' ? name : posts[0].title;
    const flags = {
        isHomepage: view.type === 'home', isPost: view.type === 'post', isPage: view.type === 'page',
        isMultipleItems: view.type === 'home', isSingleItem: view.type !== 'home', isSearch: false,
        isArchive: false, isError: false, isPreview: false, isMobile: false, pageType, type: view.type, title,
        url: view.url || '/'
    };
    return {
        blog: { ...MOCK.blog, title: name, homepageUrl: '/', url: view.url || '/', pageType, pageTitle: title, pageName: view.type === 'home' ? '' : title, metaDescription: MOCK.blog.description },
        cmtIframeInitialHeight: '90px', links: menu.map(l => ({ ...l, isCurrentPage: !!view.url && l.href.endsWith(view.url) })), newerPageUrl: '', olderPageUrl: '', mobile: false,
        labels: [...new Map(MOCK.posts.flatMap(p => p.labels).map(l => [l.name, { ...l, count: 1 }])).values()],
        view: flags, posts, post: view.type === 'home' ? undefined : posts[0], page
    };
}

// PageList widget کی settings سے آپ کا اصلی مینو
function readMenu(widget) {
    const setting = [...widget.getElementsByTagName('b:widget-setting')].find(s => s.getAttribute('name') === 'pageListJson');
    if (!setting) return null;
    try {
        return Object.values(JSON.parse(setting.textContent)).sort((a, b) => a.position - b.position);
    } catch (e) { return null; }
}

function renderTheme(xml, view, blogName, store) {
    const theme = parseTheme(xml);
    const out = document.implementation.createHTMLDocument('');
    out.documentElement.innerHTML = '<head></head><body></body>';
    const notes = new Set();
    const variables = {};
    let depth = 0;
    // یہ بلاگر کے اپنے اندرونی حصے ہیں، پریویو میں ان کی ضرورت نہیں
    const builtIn = new Set(['all-head-content', 'quickedit']);

    const lookup = scope => path => {
        let v = scope;
        for (const key of path.split('.')) {
            if (v == null) break;
            if (key === 'size' || key === 'length') v = v.length;
            else if (key === 'isEmpty' || (key === 'empty' && Array.isArray(v))) v = !v.length;
            else if (key === 'notEmpty') v = !!v.length;
            else v = Object.prototype.hasOwnProperty.call(v, key) ? v[key] : undefined;
        }
        if (v === undefined) notes.add('نمونہ ڈیٹا میں نہیں: data:' + path);
        return v;
    };
    const evaluate = (expr, scope) => {
        try { return evalExpression(expr || '', lookup(scope)); }
        catch (e) { notes.add('سمجھ نہیں آیا: ' + expr); return undefined; }
    };
    const truthy = v => Array.isArray(v) ? v.length > 0 : !!v && v !== 'false';
    const text = v => v == null ? '' : typeof v === 'object' ? (v.name ?? '') : String(v);
    const children = el => [...el.childNodes];
    const put = (parent, str) => parent.appendChild(out.createTextNode(str));

    // b:if / b:loop کے اندر b:elseif اور b:else سے حصے الگ کرنا
    function branches(el) {
        const list = [{ cond: el.getAttribute('cond'), nodes: [] }];
        children(el).forEach(n => {
            if (n.nodeName === 'b:elseif') list.push({ cond: n.getAttribute('cond'), nodes: [] });
            else if (n.nodeName === 'b:else') list.push({ cond: null, nodes: [] });
            else list[list.length - 1].nodes.push(n);
        });
        return list;
    }
    const renderAll = (nodes, parent, scope, widget) => nodes.forEach(n => render(n, parent, scope, widget));
    const includable = (root, id) => root && [...root.getElementsByTagName('b:includable')].find(n => n.getAttribute('id') === id);

    function skin(el) {
        let css = el.textContent;
        for (const m of css.matchAll(/<Variable\b[^>]*>/g)) {
            const attr = n => (m[0].match(new RegExp('\\b' + n + '="([^"]*)"')) || [])[1];
            variables[attr('name')] = attr('value') ?? attr('default') ?? '';
        }
        css = css.replace(/\$\(([\w.]+)\)/g, (m, n) => variables[n] ?? m);
        const style = out.createElement('style');
        style.textContent = css;
        out.head.appendChild(style);
    }

    function element(el, parent, scope, widget, tagName) {
        const name = tagName || el.localName;
        const isSvg = name === 'svg' || parent.namespaceURI === SVG_NS;
        const target = name === 'head' ? out.head : name === 'body' ? out.body
            : parent.appendChild(isSvg ? out.createElementNS(SVG_NS, name) : out.createElement(name));
        const set = (n, v) => { try { target.setAttribute(n, v); } catch (e) { notes.add('attribute چھوڑ دیا: ' + n); } };
        for (const a of el.attributes) {
            if (a.prefix === 'xmlns' || a.name === 'xmlns' || a.prefix === 'b' || tagName) continue;
            if (a.prefix === 'expr') {
                const v = text(evaluate(a.value, scope));
                set(a.localName, a.localName === 'class' && target.getAttribute('class') ? target.getAttribute('class') + ' ' + v : v);
            } else set(a.name, a.name === 'class' && target.getAttribute('class') ? a.value + ' ' + target.getAttribute('class') : a.value);
        }
        renderAll(children(el), target, scope, widget);
    }

    function render(node, parent, scope, widget) {
        if (node.nodeType === 3 || node.nodeType === 4) return void put(parent, node.nodeValue);
        if (node.nodeType !== 1) return;
        const tag = node.nodeName;
        const attr = n => node.getAttribute(n);

        if (node.prefix === 'data') {
            const v = lookup(scope)(node.localName);
            if (/\.body$/.test(node.localName) || node.localName === 'content') {
                const box = out.createElement('template');
                box.innerHTML = text(v);
                parent.appendChild(box.content);
            } else put(parent, text(v));
            return;
        }
        if (node.prefix !== 'b') return void element(node, parent, scope, widget);

        switch (tag) {
            case 'b:skin': case 'b:template-skin': return skin(node);
            case 'b:if': {
                const hit = branches(node).find(x => x.cond === null || truthy(evaluate(x.cond, scope)));
                if (hit) renderAll(hit.nodes, parent, scope, widget);
                return;
            }
            case 'b:loop': {
                const items = [].concat(evaluate(attr('values'), scope) || []);
                const [main, empty] = branches(node);
                if (!items.length && empty) renderAll(empty.nodes, parent, scope, widget);
                items.slice(0, 100).forEach((item, i) => {
                    const local = { ...scope, [attr('var')]: item };
                    if (attr('index')) local[attr('index')] = i;
                    renderAll(main.nodes, parent, local, widget);
                });
                return;
            }
            case 'b:with':
                return renderAll(children(node), parent, { ...scope, [attr('var')]: evaluate(attr('value'), scope) }, widget);
            case 'b:switch': {
                const value = text(evaluate(attr('var'), scope));
                let found = false, active = false, fallback = [], inDefault = false;
                for (const n of children(node)) {
                    if (n.nodeName === 'b:case') { active = !found && n.getAttribute('value') === value; found = found || active; inDefault = false; if (active) renderAll(children(n), parent, scope, widget); }
                    else if (n.nodeName === 'b:default') { active = false; inDefault = true; fallback.push(...children(n)); }
                    else if (active) render(n, parent, scope, widget);
                    else if (inDefault) fallback.push(n);
                }
                if (!found) renderAll(fallback, parent, scope, widget);
                return;
            }
            case 'b:eval':
                return void put(parent, text(evaluate(attr('expr'), scope)));
            case 'b:tag':
                return element(node, parent, scope, widget, attr('expr:name') ? text(evaluate(attr('expr:name'), scope)) : attr('name') || 'div');
            case 'b:attr': {
                if (attr('cond') && !truthy(evaluate(attr('cond'), scope))) return;
                const v = attr('expr:value') ? text(evaluate(attr('expr:value'), scope)) : attr('value');
                if (parent.setAttribute) parent.setAttribute(attr('name'), v || '');
                return;
            }
            case 'b:class':
                if (!attr('cond') || truthy(evaluate(attr('cond'), scope))) {
                    const v = attr('expr:name') ? text(evaluate(attr('expr:name'), scope)) : attr('name');
                    if (v) parent.setAttribute('class', ((parent.getAttribute('class') || '') + ' ' + v).trim());
                }
                return;
            case 'b:include': {
                if (attr('cond') && !truthy(evaluate(attr('cond'), scope))) return;
                const id = attr('expr:name') ? text(evaluate(attr('expr:name'), scope)) : attr('name');
                const found = includable(widget, id) || includable(theme, id);
                if (!found) { if (!builtIn.has(id)) notes.add('includable نہیں ملا: ' + id); return; }
                if (depth > 20) return;
                const local = { ...scope };
                const param = found.getAttribute('var');
                if (param && attr('data')) local[param] = evaluate('data:' + attr('data').replace(/^data:/, ''), scope);
                depth++;
                renderAll(children(found), parent, local, widget);
                depth--;
                return;
            }
            case 'b:section': {
                const div = parent.appendChild(out.createElement('div'));
                div.id = attr('id') || '';
                div.className = ((attr('class') || '') + ' section').trim();
                return renderAll(children(node), div, scope, widget);
            }
            case 'b:widget': {
                const div = parent.appendChild(out.createElement('div'));
                div.id = attr('id') || '';
                div.className = 'widget ' + (attr('type') || '');
                const main = includable(node, 'main');
                // HTML/Text widget کا اپنا متن widget-settings میں ہوتا ہے
                const settings = {};
                [...node.getElementsByTagName('b:widget-setting')].forEach(s => { settings[s.getAttribute('name')] = s.textContent; });
                const local = { ...scope, ...settings, title: attr('title') || '' };
                const menu = readMenu(node);
                if (menu) local.links = menu.map(l => ({ ...l, isCurrentPage: !!view.url && l.href.endsWith(view.url) }));
                if (main) renderAll(children(main), div, local, node);
                else {
                    const ph = div.appendChild(out.createElement('div'));
                    ph.setAttribute('style', 'border:2px dashed #999;padding:10px;margin:8px 0;color:#777;font:13px sans-serif');
                    ph.textContent = 'Widget: ' + (attr('title') || attr('type') || attr('id'));
                }
                return;
            }
            case 'b:includable': case 'b:defaultmarkups': case 'b:defaultmarkup':
            case 'b:widget-settings': case 'b:else': case 'b:elseif': case 'b:comment':
                return;
            default:
                notes.add('ابھی سپورٹ نہیں: <' + tag + '>');
                return renderAll(children(node), parent, scope, widget);
        }
    }

    const menu = [...theme.getElementsByTagName('b:widget')].flatMap(w => readMenu(w) || []);
    const scope = makeContext(view, blogName, menu);
    renderAll(children(theme.documentElement), out.body, scope, null);

    const shim = out.createElement('script');
    const safeJson = v => JSON.stringify(v).replace(/</g, '\\u003c');
    shim.textContent = '(' + previewShim + ')(' + safeJson(MOCK.posts) + ',' + safeJson(store || {}) + ');';
    out.head.insertBefore(shim, out.head.firstChild);
    return { html: '<!DOCTYPE html>\n' + out.documentElement.outerHTML, notes: [...notes] };
}
