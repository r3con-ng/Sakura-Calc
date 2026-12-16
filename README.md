# Sakura Calc

## Project overview and verified scope

**Sakura Calc** — Anime-inspired React calculator featuring keyboard arithmetic, three themes, decimal and percentage operations, and in-session calculation history.

**Technology:** React and Vite.

**Local quick start:** `npm ci && npm run dev`. Serve static projects over HTTP rather than opening their HTML files directly.

**Scope and limitations:** Client-side calculator; no cloud accounts or persistent calculation sync.

**Quality checks:** Verify keyboard navigation, responsive layout at 320px/390px/768px/desktop, browser-console errors, and the main user flow before release. These checks are a release checklist, not a claim that every scenario is automated.


Sakura Calc is a responsive, anime-inspired calculator built with **React 18** and **Vite 6**. It combines a themed interface with basic arithmetic, keyboard input, and a small in-session calculation history.

**Live demo:** [r3con-ng.github.io/Sakura-Calc](https://r3con-ng.github.io/Sakura-Calc/)

## Screenshots

| Desktop | Mobile |
| --- | --- |
| ![Sakura Calc desktop screenshot](docs/screenshots/sakura-calc-desktop.png) | ![Sakura Calc mobile screenshot](docs/screenshots/sakura-calc-mobile.png) |

## Features

- Addition, subtraction, multiplication, and division with operator precedence.
- Decimal input, percentage conversion, positive/negative toggle, backspace, and clear.
- Keyboard support for numbers and operators; `Enter` or `=` calculates, `Backspace` edits, and `Escape` or `Delete` clears.
- Three visual themes: Sakura Night, Ocean Spirit, and Sunset Flame.
- Recent calculation history for the current page session, with the ability to restore a previous result or clear the list.
- Responsive layout and accessible labels for calculator controls and the live result display.

## Run locally

Requires Node.js and npm.

```bash
npm ci
npm run dev
```

Open the local URL printed by Vite. Create and preview a production build with:

```bash
npm run build
npm run preview
```

## Project structure

```text
Sakura Calc/
├── docs/
│   └── screenshots/
│       ├── sakura-calc-desktop.png
│       └── sakura-calc-mobile.png
├── index.html
├── package.json
├── package-lock.json
├── src/
│   ├── App.jsx
│   ├── main.jsx
│   └── styles.css
└── vite.config.js
```

## Scope and limitations

- This is a browser-side calculator; it has no account, backend, or server-side calculation service.
- Calculation history is held in React state and is not saved after a page refresh.
- The calculator supports basic arithmetic, not parentheses, scientific functions, or symbolic algebra.
- A displayed result is a convenience for everyday arithmetic, not a substitute for independently checking high-stakes calculations.

## Local verification

A local browser smoke check on 10 December 2026 verified `1 + 2 = 3`, calculation-history creation, theme switching, keyboard clearing, no horizontal overflow at a 390 px viewport, and no browser page errors. The repository does not currently include an automated test suite.

## License

No `LICENSE` file is present. The project is **not licensed for reuse or redistribution** unless a license is added by the owner. Do not assume that public availability grants permission to copy or modify it.

## AI-assisted development

AI tools may assist with research, planning, implementation, debugging, integration, and documentation. The project owner reviews suggestions, decides which changes to keep, and remains responsible for validation. See [AI_WORKFLOW.md](AI_WORKFLOW.md).
