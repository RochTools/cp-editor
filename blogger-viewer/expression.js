// ===== بلاگر کی شرطیں اور expressions (eval استعمال نہیں ہوتا) =====
// سمجھتا ہے: data:a.b  'متن'  نمبر  == != < > <= >=  and or not && || !  + - * /  ?:  in  contains  ( )  [..] {..}
function evalExpression(source, lookup) {
    const re = /\s*(data:[\w.]+|"[^"]*"|'[^']*'|\d+(?:\.\d+)?|=>|==|!=|<=|>=|&&|\|\||\?:|[A-Za-z_][\w.]*|[-+*\/<>!?:()\[\]{},])/y;
    const tokens = [];
    const text = source.trim();
    while (re.lastIndex < text.length) {
        const m = re.exec(text);
        if (!m) throw new Error('unsupported expression');
        tokens.push(m[1]);
    }
    let i = 0;
    const vars = {}; // lambda کے متغیر، جیسے (label => label.name)
    const own = (o, k) => o != null && Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined;
    const take = (...list) => list.includes(tokens[i]) ? tokens[i++] : null;
    const need = t => { if (!take(t)) throw new Error('expected ' + t); };
    const truthy = v => Array.isArray(v) ? v.length > 0 : !!v && v !== 'false';

    function ternary() {
        const c = or();
        if (take('?:')) { const other = ternary(); return truthy(c) ? c : other; }
        if (!take('?')) return c;
        const a = ternary(); need(':'); const b = ternary();
        return truthy(c) ? a : b;
    }
    function or() { let v = and(); while (take('or', '||')) { const r = and(); v = truthy(v) || truthy(r); } return v; }
    function and() { let v = not(); while (take('and', '&&')) { const r = not(); v = truthy(v) && truthy(r); } return v; }
    function not() { return take('not', '!') ? !truthy(not()) : compare(); }
    function compare() {
        let v = sum(), op;
        while ((op = take('any', 'all', 'filter', 'map', 'first'))) v = lambda(op, [].concat(v || []));
        while ((op = take('==', '!=', '<', '>', '<=', '>=', 'in', 'contains'))) {
            const r = sum();
            const s = x => String(x ?? '');
            if (op === '==') v = s(v) === s(r);
            else if (op === '!=') v = s(v) !== s(r);
            else if (op === '<') v = Number(v) < Number(r);
            else if (op === '>') v = Number(v) > Number(r);
            else if (op === '<=') v = Number(v) <= Number(r);
            else if (op === '>=') v = Number(v) >= Number(r);
            else if (op === 'in') v = [].concat(r || []).map(s).includes(s(v));
            else v = Array.isArray(v) ? v.map(s).includes(s(r)) : s(v).includes(s(r));
        }
        return v;
    }
    // data:post.labels any (label => label.name == "x")
    function lambda(op, items) {
        need('(');
        const name = tokens[i++];
        need('=>');
        const start = i;
        const had = Object.prototype.hasOwnProperty.call(vars, name), before = vars[name];
        const results = (items.length ? items : [undefined]).map(item => { i = start; vars[name] = item; return ternary(); });
        if (had) vars[name] = before; else delete vars[name];
        need(')');
        const hits = items.length ? results : [];
        if (op === 'any') return hits.some(truthy);
        if (op === 'all') return hits.every(truthy);
        if (op === 'map') return hits;
        const kept = items.filter((_, n) => truthy(hits[n]));
        return op === 'first' ? kept[0] : kept;
    }
    // snippet(data:post.body, {length: 200}) اور resizeImage(...)
    function call(name) {
        need('(');
        const args = list(')');
        if (name === 'resizeImage') return args[0];
        const max = (args[1] && args[1].length) || 150;
        const plain = String(args[0] ?? '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
        return plain.length > max ? plain.slice(0, max).trimEnd() + '…' : plain;
    }
    function object() {
        const out = {};
        do { const key = tokens[i++]; need(':'); out[key] = ternary(); } while (take(','));
        need('}');
        return out;
    }
    function sum() {
        let v = product(), op;
        while ((op = take('+', '-'))) {
            const r = product();
            if (op === '-') v = Number(v) - Number(r);
            else v = typeof v === 'number' && typeof r === 'number' ? v + r : String(v ?? '') + String(r ?? '');
        }
        return v;
    }
    function product() {
        let v = value(), op;
        while ((op = take('*', '/'))) { const r = value(); v = op === '*' ? v * r : v / r; }
        return v;
    }
    function list(end) {
        const out = [];
        if (take(end)) return out;
        do out.push(ternary()); while (take(','));
        need(end);
        return out;
    }
    function value() {
        const t = tokens[i++];
        if (t === undefined) throw new Error('incomplete expression');
        if (t === '(') { const v = ternary(); need(')'); return v; }
        if (t === '[') return list(']');
        if (t === '{') return tokens[i + 1] === ':' ? object() : list('}');
        if (t === '-') return -value();
        if (t[0] === '"' || t[0] === "'") return t.slice(1, -1);
        if (/^\d/.test(t)) return Number(t);
        if (t.startsWith('data:')) return lookup(t.slice(5));
        if (t === 'true') return true;
        if (t === 'false') return false;
        if (t === 'snippet' || t === 'resizeImage') return call(t);
        const [head, ...path] = t.split('.');
        if (Object.prototype.hasOwnProperty.call(vars, head)) return path.reduce(own, vars[head]);
        throw new Error('unsupported: ' + t);
    }
    const result = ternary();
    if (i < tokens.length) throw new Error('unsupported: ' + tokens[i]);
    return result;
}
