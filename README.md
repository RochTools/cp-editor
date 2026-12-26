## Code Playground Pro

A Mobile-Friendly Web IDE for HTML, CSS & JavaScript

Code Playground Pro is a lightweight, browser-based code editor designed to make web development easier on both mobile devices and desktop computers.

It provides a coding environment with live preview, a built-in JavaScript console, custom mobile text selection, project management, and developer-friendly editing tools.

## Features

- Code Editor
- HTML, CSS, JavaScript, TypeScript, and TSX project files.
- CodeMirror 5 syntax highlighting.
- Auto-closing HTML tags and brackets.
- Smart indentation.
- Code formatting.
- Find and Replace.
- Code folding.
- Live syntax checking with JSHint.
- Multiple editor themes.

## Custom Mobile Experience

- Custom double-tap text selection.
- Custom floating selection toolbar.
- Touch-based draggable selection handles.
- Custom Copy, Cut, Paste, and Delete controls.
- Mobile coding keyboard toolbar.
- Mobile-friendly interface.

## Live Preview

- Instant code execution.
- Responsive device presets.
- Phone, tablet, and desktop preview sizes.
- Preview rotation.
- Sandboxed iframe execution.

## Browser TypeScript Projects

- TypeScript-containing multi-file HTML/CSS/JS/TS/TSX projects are bundled and run in the browser.
- Local relative imports, extension/index resolution, JSON/CSS imports, and local image/font/media assets are supported.
- TypeScript and TSX are transpiled in a Web Worker with the self-hosted, MIT-licensed `esbuild-wasm` 0.25.5; no server compilation or Node.js runtime is used.
- The existing preview and console pipeline displays the compiled project, runtime logs, and errors.
- Plain HTML/CSS/JS projects continue through the original preview path.

The compiler uses an HTML script entry (including inline TypeScript scripts) when available, or an active/conventional entry such as `src/main.ts`. TypeScript is transpiled, not type-checked. JSX works without React through a small built-in browser DOM runtime. Projects that explicitly import React or ReactDOM use those packages instead; Vite, npm installation, and backend execution are not required for local projects.

The pinned compiler files and their license are in `vendor/esbuild/`.

## Developer Tools

- Built-in JavaScript Console.
- Log, Error, Warning, and Info filters.
- JavaScript expression runner.
- Code snippets.
- Security Scanner.
- Undo and Redo.

## Project Management

- Multiple projects.
- File and folder management.
- Local project storage using IndexedDB.
- Import HTML, CSS, JavaScript, and TXT files.
- Export projects as a standalone HTML file.

## Settings

- Adjustable font size.
- Line wrapping.
- Line numbers.
- Smart indentation.
- Auto-closing brackets.
- Auto-run option.
- Dracula, Monokai, and Material themes.

## Progressive Web App

- PWA support.
- Web App Manifest.
- Service Worker.
- Installable application experience.
- Offline caching support.

## Security

The editor includes a basic static Security Scanner that checks code for potentially suspicious patterns.

The live preview uses a sandboxed iframe to provide an additional isolation layer.

Note: The Security Scanner is not a complete security audit, and sandboxing does not guarantee that all code is safe.

## Getting Started

1. Download or clone this repository.
2. Open the project through a local web server or HTTPS hosting.
3. Open "index.html" in your browser.
4. Start writing HTML, CSS, and JavaScript.
5. Press Run to preview your project.

No build tools or package installation are required.

External libraries are loaded through CDN links, so an internet connection is required to load those dependencies.

## Current Limitations

- TypeScript is transpiled without type-checking.
- ZIP project import and export are not implemented yet.
- Current file import supports HTML, CSS, JavaScript, and TXT files.
- Export currently generates a standalone HTML file.
- Custom touch-selection behavior may vary across browsers and devices.

## License

Code Playground Pro is available under the MIT License; see `LICENSE.md`.
Third-party libraries retain their respective licenses, including the MIT-licensed `esbuild-wasm` compiler in `vendor/esbuild/`.

## Contributing

Code Playground Pro is an open-source project, and contributions are welcome!

## You can help by:

- Reporting bugs.
- Testing on different mobile devices.
- Testing desktop browser compatibility.
- Improving the custom text-selection system.
- Suggesting new features.
- Improving performance and security.
- Submitting pull requests.

Every contribution can help make this project better.

## Future Plans

- Complete ZIP project import and export.
- Improved cross-browser touch and pointer support.
- Advanced project management.
- More editor customization.
- Additional developer tools.

## Technologies Used

- HTML5
- CSS3
- JavaScript
- CodeMirror 5
- JSHint
- JS Beautify
- IndexedDB
- Service Workers
- Progressive Web App (PWA)

## Third-Party Credits
CodeMirror 5
This project uses CodeMirror 5 as its code editor component.
CodeMirror is an open-source project created by Marijn Haverbeke and contributors

- CodeMirror is an open-source project created by Marijn Haverbeke and contributors.
Project: CodeMirror
## Version: 5.65.2
Website: https://codemirror.net/5/
License: MIT License
Copyright: Copyright (C) 2017 by Marijn Haverbeke and others.
The CodeMirror project is used under its original MIT License. All rights to CodeMirror belong to their respective authors and contributors.

## Browser Compiler Credit
`esbuild-wasm` 0.25.5 is an open-source project by Evan Wallace and contributors.
Project: https://github.com/evanw/esbuild
License: MIT — see `vendor/esbuild/LICENSE.md`.

## Official Links:
Website: https://codemirror.net/5/
Source Code: https://github.com/codemirror/codemirror5
License: https://github.com/codemirror/codemirror5/blob/master/LICENSE



## Support the Project

If you find Code Playground Pro useful, consider giving the repository a star ⭐ and contributing to its development.

Built for Mobile. Designed for Desktop. Open for Everyone.

Let's make coding easier on every device! 
