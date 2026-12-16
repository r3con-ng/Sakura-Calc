# Sakura Calc

**A little calculator built to explore the beauty of [sakura-rain](https://www.npmjs.com/package/sakura-rain), with three animated themes, keyboard arithmetic, session history and looping background music.**

[Live demo](https://r3con-ng.github.io/Sakura-Calc/) · Built with React 18 and Vite 6

## Why I built it

I came across [this Instagram reel showcasing Sakura Rain](https://www.instagram.com/reel/DgsO9ftJET5/) and loved the beauty of the falling cherry blossoms. I had to give it a try. Sakura Calc is my small hands-on experiment with that effect: a simple everyday calculator with an anime-inspired atmosphere, a glowing moon, theme-aware petals and a looping Blue Bird soundtrack.

The cherry blossom animation uses the real [sakura-rain](https://www.npmjs.com/package/sakura-rain) npm package by [neetikapaliwal98](https://github.com/neetikapaliwal98), with full credit to the [upstream open-source project](https://github.com/neetikapaliwal98/sakura-rain). The calculator's interface and functionality are my own project.

## Screenshots

| Desktop | Mobile |
| --- | --- |
| ![Sakura Calc desktop screenshot](docs/screenshots/sakura-calc-desktop.png) | ![Sakura Calc mobile screenshot](docs/screenshots/sakura-calc-mobile.png) |

## Features

- Basic arithmetic with operator precedence, decimal input, percentage conversion, sign toggle, backspace and clear.
- Three animated themes: Sakura Night, Ocean Spirit and Sunset Flame. Cherry blossoms are drawn by sakura-rain's canvas renderer with theme-aware colors, reduced-motion support and click-through behavior.
- Eight recent calculations in the current session; restore a result or clear history.
- Looping **Blue Bird (Naruto)** background track, with a play/pause button and volume slider. Default volume is 25%. The web copy is compressed to 128 kbps (3.39 MB).
- The 80 kbps Opus/WebM track downloads in the background with progress. The complete file is saved in persistent browser Cache Storage when supported, so subsequent visits can reuse it without downloading the song again. Playback starts from memory, preventing network buffering during listening and looping. If storage is blocked or cleared, the app falls back to a normal download. Browser eviction is possible; the cache does not make the entire site available offline. Cancel the queued start or retry a failed download using the music button. Browsers may still block audible autoplay; use Play or interact with the calculator after loading. Manual pause remains paused until Play is pressed.
- Responsive layout and keyboard-accessible controls: the compact desktop layout fits browser viewports from 500 to 820 pixels high without page scrolling, while history scrolls within its own panel. The slim calculator layout uses a single-line numeric display with horizontal access to long values. Smaller windows and narrow mobile layouts can scroll normally.

## Run locally

Requires Node.js and npm.

    npm ci
    npm run dev

Open the URL printed by Vite. For a production build:

    npm test
    npm run build
    npm run preview

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| 0–9, . | Digits and decimal point |
| +, -, *, /, x | Arithmetic |
| % | Divide the current operand by 100 |
| Enter or = | Calculate (Enter activates a keyboard-focused button when appropriate) |
| Backspace | Edit |
| Esc or Delete | Clear |

## Project structure

    public/audio/blue-bird-80.webm  Opus background recording
    public/third-party/         Third-party license notice
    src/App.jsx                Calculator UI and themes
    src/calculator.js           Arithmetic parser and state transitions
    src/MusicPlayer.jsx         Playback and volume controls
    src/styles.css             Responsive styling and animations
    tests/calculator.test.js   Automated arithmetic regression tests
    .github/workflows/         Test, build and GitHub Pages deployment

## Scope and verification

- Browser-side application; no backend, accounts or persisted calculator history.
- Uses JavaScript floating-point arithmetic and normalizes completed results to 12 significant digits; not intended for high-stakes or arbitrary-precision calculations.
- Percent converts the current operand to its value divided by 100; not context-dependent percentage markup.
- No scientific functions, parentheses or symbolic algebra.
- Run the automated tests with npm test and the production build with npm run build. CI runs the same tests before deploying.
- Local verification: eight arithmetic regression tests passed, plus a production build and Chromium checks covering the canvas effect, click-through behavior, theme switching, reduced motion, keyboard and touch input, music playback/looping and responsive views at 320px, 390px, 768px and 1440px.

## Audio and license

The [sakura-rain](https://github.com/neetikapaliwal98/sakura-rain) package is MIT-licensed; its license notice is included at [public/third-party/sakura-rain-LICENSE.txt](public/third-party/sakura-rain-LICENSE.txt). This does not license Sakura Calc itself.

The bundled Opus/WebM file is an 80 kbps compressed web copy of the recording supplied by the project owner, who confirmed permission to redistribute it publicly. The owner also supplied [this YouTube video as a reference](https://www.youtube.com/watch?v=ziABaAUq5Ck); the app does not extract or stream YouTube audio. The original MP3 is preserved separately. Opus/WebM requires a compatible modern browser. No ownership of Naruto, Blue Bird or the underlying composition is claimed. Audio rights are separate from the source code.

No source-code LICENSE file is present; do not assume public availability grants permission to reuse or redistribute the code.

## AI-assisted development

AI tools may assist with research, planning, implementation, debugging, integration and documentation. The project owner evaluates changes and remains responsible for review and validation. See [AI_WORKFLOW.md](AI_WORKFLOW.md).
