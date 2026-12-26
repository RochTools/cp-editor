// ===== PROJECT COMPILER (browser-only multi-file TS/JS) =====
// Plain HTML/CSS/JS projects keep the original preview path. This module is
// used only when a project contains TS/TSX/JSX or an inline TS script.
const CP_COMPILER_WORKER_URL = new URL('./js/project-compiler.worker.js', document.baseURI).href;
let cpCompilerWorker = null;
let cpCompilerSequence = 0;
let cpCompilerQueue = Promise.resolve();

function cpNormalizePath(path) {
    const parts = [];
    String(path || '').replace(/\\/g, '/').split('/').forEach(part => {
        if (!part || part === '.') return;
        if (part === '..') {
            if (parts.length) parts.pop();
            return;
        }
        parts.push(part);
    });
    return parts.join('/');
}

function cpDirname(path) {
    const normalized = cpNormalizePath(path);
    const index = normalized.lastIndexOf('/');
    return index < 0 ? '' : normalized.slice(0, index);
}

function cpExtension(path) {
    const match = String(path || '').toLowerCase().match(/(\.[^.\/]+)$/);
    return match ? match[1] : '';
}

function cpIsTsFile(path) {
    return /\.(?:ts|tsx|mts|cts|jsx)$/i.test(path || '') && !/\.d\.ts$/i.test(path || '');
}

function cpIsJsFile(path) {
    return /\.(?:js|mjs|cjs|ts|tsx|mts|cts|jsx)$/i.test(path || '');
}

function cpIsExternal(specifier) {
    return /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(specifier || '');
}

function cpResolvePath(specifier, fromPath) {
    const clean = String(specifier || '').split('#')[0].split('?')[0];
    if (!clean || cpIsExternal(clean)) return '';
    const base = clean.startsWith('/') ? '' : cpDirname(fromPath || '');
    return cpNormalizePath((clean.startsWith('/') ? clean : base + '/' + clean).replace(/^\/+/, ''));
}

function cpProjectFiles() {
    const files = {};
    if (typeof store !== 'undefined' && store && active()) {
        Object.entries(active().files || {}).forEach(([path, text]) => {
            if (typeof text === 'string') files[path] = text;
        });
    }
    // codeStorage contains the latest editor buffer, including unsaved changes.
    Object.keys(codeStorage).forEach(key => {
        if (typeof codeStorage[key] === 'string') files[MAIN[key] || key] = codeStorage[key];
    });
    return files;
}

const CP_MEDIA_EXTENSIONS = [
    '.png', '.jpg', '.jpeg', '.gif', '.svg', '.webp', '.avif', '.ico',
    '.woff', '.woff2', '.ttf', '.otf', '.mp3', '.wav', '.ogg', '.mp4',
    '.webm', '.wasm', '.pdf'
];

function cpProjectMedia(files) {
    const project = typeof store !== 'undefined' && store ? active() : null;
    const media = (project && project.media) || {};
    const paths = Object.keys(media);
    if (!paths.length) return {};

    // Only send assets referenced by the project. This avoids copying a large
    // media library into the worker on every Run, while still covering imports,
    // HTML attributes, CSS url(...) and fetch()/new URL() string references.
    const normalizedPaths = new Set(paths.map(cpNormalizePath));
    const referenced = new Set();
    const addReference = (value, fromPath) => {
        if (typeof value !== 'string') return;
        let clean = value.trim().split('#')[0].split('?')[0];
        if (!clean || cpIsExternal(clean)) return;
        const candidates = clean.startsWith('/')
            ? [cpNormalizePath(clean)]
            : [cpNormalizePath(cpDirname(fromPath) + '/' + clean), cpNormalizePath(clean)];
        const expanded = [];
        candidates.forEach(path => {
            expanded.push(path);
            // Match the worker's extensionless asset resolution as well.
            if (!/\.[^/]+$/.test(path)) CP_MEDIA_EXTENSIONS.forEach(extension => expanded.push(path + extension));
        });
        expanded.forEach(path => { if (normalizedPaths.has(path)) referenced.add(path); });
    };

    Object.entries(files || {}).forEach(([path, source]) => {
        if (typeof source !== 'string') return;
        const quoted = /(["'`])([^"'`\r\n]+)\1/g;
        let match;
        while ((match = quoted.exec(source))) addReference(match[2], path);
        const cssUrl = /url\(\s*(?:["']([^"']+)["']|([^)"'\s]+))\s*\)/gi;
        while ((match = cssUrl.exec(source))) addReference(match[1] || match[2], path);
        const attribute = /\b(?:src|href|poster)\s*=\s*([^\s>]+)/gi;
        while ((match = attribute.exec(source))) addReference(match[1].replace(/^["']|["']$/g, ''), path);
    });

    const result = {};
    paths.forEach(path => {
        if (referenced.has(cpNormalizePath(path))) result[path] = media[path];
    });
    return result;
}

function cpAttribute(attributes, name) {
    const expression = new RegExp('\\b' + name + '\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\'|([^\\s>]+))', 'i');
    const match = String(attributes || '').match(expression);
    return match ? (match[1] ?? match[2] ?? match[3] ?? '') : '';
}

function cpLooksLikeTypeScript(source) {
    // Keep this conservative: ordinary JavaScript should continue through the
    // legacy path. These are syntax forms that JavaScript itself does not use.
    const code = String(source || '')
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/^\s*\/\/.*$/gm, '');
    return /\b(?:interface|enum|namespace|declare|abstract)\s+[A-Za-z_$]|\btype\s+[A-Za-z_$][\w$]*\s*=|\b(?:const|let|var)\s+[A-Za-z_$][\w$]*\s*:\s*[A-Za-z_$]|\)\s*:\s*[A-Za-z_$][\w$]*\s*\{|\s+as\s+(?:const|[A-Za-z_$])|\bsatisfies\s+[A-Za-z_$]/.test(code);
}

function cpScriptTags(html, pagePath) {
    const tags = [];
    const expression = /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi;
    let match;
    while ((match = expression.exec(html || ''))) {
        const attributes = match[1] || '';
        const body = match[2] || '';
        const src = cpAttribute(attributes, 'src');
        const type = cpAttribute(attributes, 'type').toLowerCase();
        const local = !!src && !cpIsExternal(src);
        tags.push({
            index: tags.length,
            full: match[0],
            attributes,
            body,
            src,
            type,
            local,
            path: local ? cpResolvePath(src, pagePath) : '',
            isModule: type === 'module',
            isTsType: ['text/typescript', 'application/typescript', 'text/tsx'].includes(type),
            looksTs: cpLooksLikeTypeScript(body)
        });
    }
    return tags;
}

function cpHasModuleSyntax(source) {
    return /(^|[\r\n])\s*(?:import|export)(?:\s|\{|\*|["'])|import\.meta|(^|[\r\n])\s*await\s/m.test(source || '');
}

function cpLoader(path) {
    const extension = cpExtension(path);
    return ({
        '.ts': 'ts', '.tsx': 'tsx', '.mts': 'ts', '.cts': 'ts',
        '.js': 'js', '.mjs': 'js', '.cjs': 'js', '.jsx': 'jsx',
        '.json': 'json', '.css': 'css'
    })[extension] || 'js';
}

function cpEntryForTag(tag, files, pagePath, hasTs) {
    if (tag.src) {
        if (!tag.local || !cpIsJsFile(tag.path)) return null;
        const source = files[tag.path];
        if (typeof source !== 'string') return null;
        // Once a project contains TS/JSX, bundle every local script entry.
        // This also makes the safe srcdoc preview independent of raw .ts URLs.
        if (!hasTs && !cpIsTsFile(tag.path) && !tag.isTsType) return null;
        return {
            index: tag.index,
            path: tag.path,
            source,
            loader: cpLoader(tag.path),
            format: tag.isModule || cpHasModuleSyntax(source) ? 'esm' : 'iife'
        };
    }

    if (!tag.isModule && !tag.isTsType && !tag.looksTs) return null;
    if (!hasTs && !tag.isTsType && !tag.looksTs) return null;
    const directory = cpDirname(pagePath);
    const path = cpNormalizePath(directory + '/__cp_inline_' + tag.index + '.ts');
    return {
        index: tag.index,
        path,
        source: tag.body,
        loader: tag.type === 'text/tsx' ? 'tsx' : 'ts',
        format: tag.isModule || cpHasModuleSyntax(tag.body) ? 'esm' : 'iife'
    };
}

function cpFindEntry(files) {
    const activePath = currentFile && (MAIN[currentFile] || currentFile);
    if (activePath && cpIsTsFile(activePath) && typeof files[activePath] === 'string') return activePath;
    const preferred = [
        'src/main.ts', 'src/index.ts', 'main.ts', 'index.ts', 'app.ts',
        'src/main.tsx', 'src/index.tsx', 'main.tsx', 'index.tsx'
    ];
    for (const path of preferred) {
        if (typeof files[path] === 'string') return path;
    }
    return Object.keys(files).find(path => cpIsTsFile(path)) || '';
}

function cpReadImportMap(html) {
    const match = String(html || '').match(/<script\b[^>]*\btype\s*=\s*["']importmap["'][^>]*>([\s\S]*?)<\/script\s*>/i);
    if (!match) return null;
    try {
        const value = JSON.parse(match[1]);
        return value && typeof value === 'object' ? value : null;
    } catch {
        return null;
    }
}

function cpReplaceScript(html, index, replacement) {
    let current = -1;
    return String(html || '').replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, match => {
        current += 1;
        return current === index ? replacement : match;
    });
}

function cpInlineScript(code, format) {
    // Prevent a string containing </script> from ending the host HTML script.
    const safeCode = String(code || '').replace(/<\/script/gi, '<\\/script');
    return `<script${format === 'esm' ? ' type="module"' : ''}>${safeCode}</script>`;
}

function cpAppendScript(html, script) {
    if (/<\/body\s*>/i.test(html)) {
        // A callback avoids JavaScript replacement-string expansions such as
        // $& and $' when a bundle contains those characters.
        return html.replace(/<\/body\s*>/i, () => script + '</body>');
    }
    return String(html || '') + script;
}

function cpRunCompiler(entries, files, media, importMap, importMapBase) {
    const execute = () => new Promise((resolve, reject) => {
        let worker = cpCompilerWorker;
        try {
            if (!worker) {
                worker = new Worker(CP_COMPILER_WORKER_URL);
                cpCompilerWorker = worker;
            }
        } catch (error) {
            reject(new Error('Could not start the project compiler worker: ' + (error.message || error)));
            return;
        }

        const id = ++cpCompilerSequence;
        const timeout = setTimeout(() => {
            worker.terminate();
            if (cpCompilerWorker === worker) cpCompilerWorker = null;
            reject(new Error('Project compilation timed out. Try a smaller project or a desktop browser.'));
        }, 120000);

        const finish = (error, results) => {
            clearTimeout(timeout);
            if (error) {
                worker.terminate();
                if (cpCompilerWorker === worker) cpCompilerWorker = null;
                reject(error instanceof Error ? error : new Error(String(error)));
            } else {
                // Keep the initialized worker alive for the next Run/auto-run.
                resolve(results);
            }
        };

        worker.onmessage = event => {
            if (!event.data || event.data.id !== id) return;
            if (event.data.error) finish(new Error(event.data.error));
            else finish(null, event.data.results || []);
        };
        worker.onerror = event => {
            event.preventDefault();
            finish(new Error(event.message || 'The project compiler worker stopped unexpectedly.'));
        };
        try {
            worker.postMessage({
                id,
                files,
                media,
                entries: entries.map(entry => ({
                    index: entry.index,
                    path: entry.path,
                    source: entry.source,
                    loader: entry.loader,
                    format: entry.format
                })),
                importMap: importMap || null,
                importMapBase: importMapBase || ''
            });
        } catch (error) {
            finish(new Error('Could not send project files to the compiler: ' + (error.message || error)));
        }
    });

    // A single worker processes one build at a time. A failed build must not
    // prevent the next Run button press from creating a fresh worker.
    const result = cpCompilerQueue.then(execute, execute);
    cpCompilerQueue = result.catch(() => {});
    return result;
}

async function compileProjectForPreview() {
    const files = cpProjectFiles();
    const media = cpProjectMedia(files);
    const page = mainPage();
    const pagePath = MAIN[page] || page;
    const rawHtml = codeStorage[page] || '';
    const tags = cpScriptTags(rawHtml, pagePath);
    const hasTs = Object.keys(files).some(cpIsTsFile) || tags.some(tag => tag.isTsType || tag.looksTs);
    if (!hasTs) return null;

    const entries = [];
    tags.forEach(tag => {
        const entry = cpEntryForTag(tag, files, pagePath, hasTs);
        if (entry) entries.push(entry);
    });

    // A project can contain TS files without an HTML script tag. In that case
    // use the active TS file or a conventional entry point and append its bundle.
    if (!entries.length) {
        const entryPath = cpFindEntry(files);
        if (entryPath) {
            entries.push({
                index: -1,
                path: entryPath,
                source: files[entryPath],
                loader: cpLoader(entryPath),
                format: cpHasModuleSyntax(files[entryPath]) ? 'esm' : 'iife'
            });
        }
    }
    if (!entries.length) return null;

    // Preserve the old behavior of appending script.js when HTML does not
    // reference it, unless an entry already imports that file.
    const defaultPath = MAIN.js;
    const defaultReferenced = tags.some(tag => tag.path === defaultPath) ||
        entries.some(entry => entry.path === defaultPath || /script\.js|\.\/script\.js/.test(entry.source || ''));
    if (!defaultReferenced && typeof files[defaultPath] === 'string' && files[defaultPath].trim()) {
        entries.push({
            index: -1,
            path: defaultPath,
            source: files[defaultPath],
            loader: 'js',
            format: cpHasModuleSyntax(files[defaultPath]) ? 'esm' : 'iife'
        });
    }

    const importMap = cpReadImportMap(rawHtml);
    // raw:true keeps the original script tags so their positions can be
    // replaced with compiled bundles. CSS/media handling stays shared.
    const base = buildProject({ raw: true });
    const results = await cpRunCompiler(
        entries, files, media, importMap, importMap ? pagePath : ''
    );

    let html = base.html;
    let css = base.css || '';
    results.forEach(result => {
        if (result.warnings && result.warnings.length) {
            result.warnings.forEach(warning => addConsoleMessage('warn', 'Build: ' + warning));
        }
        const script = cpInlineScript(result.code, result.format);
        html = result.index >= 0
            ? cpReplaceScript(html, result.index, script)
            : cpAppendScript(html, script);
        if (result.css) css += (css ? '\n' : '') + result.css;
    });

    // Compiled scripts are already in the HTML. Do not append script.js a
    // second time through the legacy `js` field.
    return { html, css, js: '' };
}

// ===== TAILWIND =====
// Vite plugins do not run here, so Tailwind CSS is compiled inside the preview
// by the official browser build (v4, or the Play CDN for old v3 projects).
const CP_TW = /@tailwind\s+(?:base|components|utilities)|@import\s+(?:url\(\s*)?["'](?:https:\/\/esm\.sh\/)?tailwindcss(?:["'\/])/;

async function cpTailwind(project) {
    let css = project.css || '';
    // Stylesheets added with <link> never reach project.css: inline the
    // Tailwind ones, otherwise the browser gets the raw @import and ignores it.
    const files = cpProjectFiles();
    const page = mainPage();
    const html = project.html.replace(/<link\b[^>]*>/gi, tag => {
        const href = cpAttribute(tag, 'href');
        const path = fileUrls[href] || cpResolvePath(href, MAIN[page] || page);
        const text = files[path];
        if (!/\.css$/i.test(path) || typeof text !== 'string' || !CP_TW.test(text)) return tag;
        css += '\n' + text;
        return '';
    });
    project = { ...project, html };
    const v3 = /@tailwind\s+(?:base|components|utilities)/.test(css);
    const v4 = /@import\s+(?:url\(\s*)?["'](?:https:\/\/esm\.sh\/)?tailwindcss(?:["'\/])/.test(css);
    if (!v3 && !v4) {
        addConsoleMessage('info', 'Tailwind: not found in this project CSS');
        return project;
    }
    addConsoleMessage('info', 'Tailwind: enabled (' + (v3 ? 'v3' : 'v4') + ')');

    // The browser build stops completely on @plugin / @config: remove them.
    css = css.replace(/@(?:plugin|config)\s+(["'])[^"']*\1\s*(?:;|\{[^}]*\})/g, rule => {
        addConsoleMessage('warn', 'Tailwind: skipped, not supported in preview: ' + rule);
        return '';
    });

    // tw-animate-css is plain CSS, so its text can be put inside the block.
    const animate = /@import\s+(?:url\(\s*)?["'](?:https:\/\/esm\.sh\/)?tw-animate-css["']\s*\)?\s*;/;
    if (animate.test(css)) {
        let text = '';
        try {
            const response = await fetch('https://cdn.jsdelivr.net/npm/tw-animate-css@1.4.0/dist/tw-animate.css');
            if (response.ok) text = await response.text();
        } catch {}
        if (!text) addConsoleMessage('warn', 'Tailwind: tw-animate-css could not be downloaded');
        css = css.replace(animate, () => text);
    }

    // Tailwind imports stay in the Tailwind block. Other imports (fonts etc.)
    // go to a normal <style>, because the browser build rejects them.
    const others = [];
    css = css.replace(/@import\s+(?:url\(\s*)?(["'])(.*?)\1\s*\)?[^;]*;/g, (rule, quote, url) => {
        if (/^(?:https:\/\/esm\.sh\/)?tailwindcss(?:\/|$)/.test(url)) {
            return rule.replace('https://esm.sh/', '');
        }
        others.push(rule);
        return '';
    });
    const src = v3
        ? 'https://cdn.tailwindcss.com/3.4.17'
        : 'https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4.1.13';
    const block = (others.length ? '<style>' + others.join('\n') + '</style>' : '') +
        '<style type="text/tailwindcss">' + css.replace(/<\/style/gi, '<\\/style') + '</style>' +
        '<script src="' + src + '"><\/script>';
    return { ...project, html: cpAppendScript(project.html, block), css: '' };
}
