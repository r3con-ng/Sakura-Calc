# Sakura Calc

**An anime-inspired calculator with three animated themes, keyboard arithmetic, session history, and looping background music with play/pause and volume controls.**

[Live demo](https://r3con-ng.github.io/Sakura-Calc/) · Built with React 18 and Vite 6

## Screenshots

| Desktop | Mobile |
| --- | --- |
| ![Sakura Calc desktop screenshot](docs/screenshots/sakura-calc-desktop.png) | ![Sakura Calc mobile screenshot](docs/screenshots/sakura-calc-mobile.png) |

## Features

- Basic arithmetic with operator precedence, decimal input, percentage conversion, sign toggle, backspace and clear.
- Three animated themes: Sakura Night, Ocean Spirit and Sunset Flame, with reduced-motion support.
- Eight recent calculations in the current session; restore a result or clear history.
- Looping **Blue Bird (Naruto)** background track, with a play/pause button and volume slider. Default volume is 25%.
- Playback attempts to start when the app opens. Browsers may block audible autoplay; use Play or interact with the calculator to start it. Pausing manually keeps it paused until you press Play again.
- Responsive layout and keyboard-accessible controls.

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

    public/audio/blue-bird.mp3  Background recording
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
- Release checklist: verify playback and pause, browser autoplay fallback, theme switching, keyboard input, history restore, and responsive views at 320px, 390px, 768px and desktop.

## Audio and license

The bundled MP3 is the recording supplied by the project owner, who confirmed permission to redistribute it publicly. No ownership of Naruto, Blue Bird or the underlying composition is claimed. Audio rights are separate from the source code.

No source-code LICENSE file is present; do not assume public availability grants permission to reuse or redistribute the code.

## AI-assisted development

AI tools may assist with research, planning, implementation, debugging, integration and documentation. The project owner evaluates changes and remains responsible for review and validation. See [AI_WORKFLOW.md](AI_WORKFLOW.md).
