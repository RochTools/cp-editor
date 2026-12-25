// ===== SNIPPETS =====
const snippets = {
    html: [
        { title: 'HTML5 Boilerplate', desc: 'Complete starter template', tag: 'HTML', code: `<!DOCTYPE html>\n<html lang="en">\n<head>\n    <meta charset="UTF-8">\n    <meta name="viewport" content="width=device-width, initial-scale=1.0">\n    <title>Document</title>\n    <link rel="stylesheet" href="style.css">\n</head>\n<body>\n    \n    <script src="script.js"><\/script>\n</body>\n</html>` },
        { title: 'Flexbox Container', desc: 'Centered flex layout', tag: 'HTML', code: `<div style="display:flex;align-items:center;justify-content:center;height:100vh;">\n    <div>Centered Content</div>\n</div>` },
        { title: 'Form', desc: 'Basic input form', tag: 'HTML', code: `<form>\n    <input type="text" placeholder="Name">\n    <input type="email" placeholder="Email">\n    <button type="submit">Submit</button>\n</form>` },
        { title: 'Navigation', desc: 'Simple nav bar', tag: 'HTML', code: `<nav>\n    <a href="#">Home</a>\n    <a href="#">About</a>\n    <a href="#">Contact</a>\n</nav>` }
    ],
    css: [
        { title: 'CSS Reset', desc: 'Universal reset styles', tag: 'CSS', code: `* {\n    margin: 0;\n    padding: 0;\n    box-sizing: border-box;\n}` },
        { title: 'Glassmorphism', desc: 'Glass card effect', tag: 'CSS', code: `.glass {\n    background: rgba(255,255,255,0.1);\n    backdrop-filter: blur(10px);\n    border: 1px solid rgba(255,255,255,0.2);\n    border-radius: 16px;\n    padding: 20px;\n}` },
        { title: 'CSS Variables', desc: 'Color theme variables', tag: 'CSS', code: `:root {\n    --primary: #7c3aed;\n    --secondary: #10b981;\n    --dark: #1e1e2e;\n    --text: #e2e8f0;\n}` },
        { title: 'Hover Button', desc: 'Animated button style', tag: 'CSS', code: `.btn {\n    background: #7c3aed;\n    color: white;\n    border: none;\n    padding: 12px 28px;\n    border-radius: 8px;\n    cursor: pointer;\n    transition: all 0.3s;\n}\n.btn:hover {\n    transform: translateY(-2px);\n    box-shadow: 0 8px 24px rgba(124,58,237,0.4);\n}` }
    ],
    js: [
        { title: 'Fetch API', desc: 'HTTP GET request', tag: 'JS', code: `fetch('https://api.example.com/data')\n    .then(res => res.json())\n    .then(data => console.log(data))\n    .catch(err => console.error(err));` },
        { title: 'LocalStorage', desc: 'Save and load data', tag: 'JS', code: `// Save\nlocalStorage.setItem('key', JSON.stringify(data));\n\n// Load\nconst data = JSON.parse(localStorage.getItem('key') || 'null');` },
        { title: 'Event Listener', desc: 'Click event handler', tag: 'JS', code: `document.getElementById('btn').addEventListener('click', function(e) {\n    e.preventDefault();\n    console.log('Clicked!');\n});` },
        { title: 'Async/Await', desc: 'Async function template', tag: 'JS', code: `async function getData() {\n    try {\n        const res = await fetch('https://api.example.com');\n        const data = await res.json();\n        return data;\n    } catch(err) {\n        console.error('Error:', err);\n    }\n}\n\ngetData().then(data => console.log(data));` }
    ]
};

function renderSnippets() {
    const list = document.getElementById('snippetsList');
    const items = snippets[currentLang] || snippets.html;
    list.innerHTML = items.map((s, i) => `
        <div class="snippet-item" onclick="insertSnippet(${i})">
            <div class="snippet-title"><span class="snippet-tag">${s.tag}</span> ${s.title}</div>
            <div class="snippet-desc">${s.desc}</div>
        </div>
    `).join('');
}

window.insertSnippet = function(i) {
    const items = snippets[currentLang] || snippets.html;
    editor.replaceSelection(items[i].code);
    document.getElementById('snippetsModal').classList.remove('show');
    showNotification('✅ Snippet inserted!');
};

document.getElementById('btnSnippets').addEventListener('click', () => {
    renderSnippets();
    document.getElementById('snippetsModal').classList.add('show');
});
document.getElementById('closeSnippets').addEventListener('click', () => {
    document.getElementById('snippetsModal').classList.remove('show');
});
document.getElementById('snippetsModal').addEventListener('click', (e) => {
    if (e.target === document.getElementById('snippetsModal')) document.getElementById('snippetsModal').classList.remove('show');
});
