// ===== DEFAULT CODE =====
const defaultCode = {
    html: `<!DOCTYPE html>
<html>
<head>
    <title>Hello World</title>
</head>
<body>
    <div class="container">
        <h1>Hello World! 👋</h1>
        <p>Edit HTML, CSS & JS — then tap <strong>Run</strong></p>
        <button id="btn">Click Me ✨</button>
        <div id="output"></div>
    </div>
</body>
</html>`,
    css: `body {
    font-family: sans-serif;
    background: linear-gradient(135deg, #667eea, #764ba2);
    color: white;
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    margin: 0;
}
.container {
    text-align: center;
    background: rgba(255,255,255,0.1);
    padding: 40px;
    border-radius: 20px;
    backdrop-filter: blur(10px);
}
h1 { font-size: 2.5rem; margin-bottom: 10px; }
button {
    background: #10b981;
    color: white;
    border: none;
    padding: 14px 36px;
    border-radius: 50px;
    font-size: 1rem;
    margin-top: 20px;
    cursor: pointer;
    transition: transform 0.2s;
}
button:hover { transform: scale(1.05); }
#output { margin-top: 16px; font-size: 1.2rem; }`,
    js: `console.log('Hello! 👋');
console.info('Code Playground Pro loaded!');

document.getElementById('btn').onclick = function() {
    document.getElementById('output').innerHTML = '<h3>Clicked! 🎉</h3>';
    console.log('Button clicked!');
    console.success('Nice one!');
};`
};
