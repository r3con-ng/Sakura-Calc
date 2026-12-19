import React, { memo, useEffect, useLayoutEffect, useReducer, useRef, useState } from "react";
import { SakuraRain } from "sakura-rain";
import { calculatorReducer, initialState, formatExpression } from "./calculator.js";
import MusicPlayer from "./MusicPlayer.jsx";

const keys = [
  ["AC", "clear", "utility clear", "Clear all"],
  ["⌫", "backspace", "utility", "Backspace"],
  ["%", "%", "utility", "Percent"],
  ["÷", "/", "operator", "Divide"],
  ["7", "7"], ["8", "8"], ["9", "9"], ["×", "*", "operator", "Multiply"],
  ["4", "4"], ["5", "5"], ["6", "6"], ["−", "-", "operator", "Subtract"],
  ["1", "1"], ["2", "2"], ["3", "3"], ["+", "+", "operator", "Add"],
  ["±", "negate", "utility", "Toggle positive or negative"],
  ["0", "0"], [".", ".", "", "Decimal point"], ["=", "equals", "equals", "Calculate"],
];

const themes = {
  sakura: { name: "Sakura night", colors: ["#ff77b7", "#ffb7ce", "#fff1fa"] },
  ocean: { name: "Ocean spirit", colors: ["#4de2ff", "#9decff", "#effdff"] },
  sunset: { name: "Sunset flame", colors: ["#ff9f68", "#ff8d9d", "#fff9f2"] },
};

const stars = Array.from({ length: 13 }, (_, i) => ({
  left: ((i * 29 + 5) % 96) + "%",
  top: ((i * 37 + 9) % 86) + "%",
  animationDelay: ((i % 6) * 0.4) + "s",
}));

const shortcuts = { Enter: "equals", "=": "equals", Escape: "clear",
  Backspace: "backspace", Delete: "clear", x: "*", X: "*" };

function MoonIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M20.2 15.2A8.8 8.8 0 0 1 8.8 3.8 8.9 8.9 0 1 0 20.2 15.2Z"
        stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="m16.6 4.3.45 1.05 1.05.45-1.05.45-.45 1.05-.45-1.05-1.05-.45 1.05-.45.45-1.05Z" fill="currentColor" />
    </svg>
  );
}

function HistoryIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4.5 8.5V4.8m0 0h3.7m-3.7 0A8.8 8.8 0 1 1 3.2 14"
        stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M12 7.5V12l3 2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

const Background = memo(function Background({ theme }) {
  const layer = useRef(null);
  const rainRef = useRef(null);

  useEffect(() => {
    const rain = new SakuraRain({
      container: layer.current,
      count: 68,
      speed: 0.65,
      wind: 0.2,
      size: [16, 33],
      opacity: [0.42, 0.82],
      colors: themes[theme].colors,
      zIndex: 0,
    });
    rainRef.current = rain;
    return () => {
      rainRef.current = null;
      rain.destroy();
    };
    // The instance is created once; theme changes recolor the live petals below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    rainRef.current?.update({ colors: themes[theme].colors });
  }, [theme]);

  return (
    <>
      <div className="noise" aria-hidden="true" />
      <div className="moon" aria-hidden="true" />
      <div className="petals" ref={layer} aria-hidden="true" />
      {stars.map((style, i) => <span key={i} className="star" style={style} aria-hidden="true" />)}
    </>
  );
});

export default function App() {
  const [state, dispatch] = useReducer(calculatorReducer, initialState);
  const [theme, setTheme] = useState("sakura");
  const { expression, display, history, context, revision } = state;
  const resultRef = useRef(null);
  useLayoutEffect(() => {
    const result = resultRef.current;
    if (result) result.scrollLeft = result.scrollWidth;
  }, [display, revision]);
  const input = value => dispatch({ type: "input", value });

  useEffect(() => {
    document.body.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    function onKeyDown(event) {
      const target = event.target;
      if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing ||
          target instanceof Element && target.closest("input:not([type='range']), textarea, select, [contenteditable]")) return;
      // Enter on a keyboard-focused control keeps its native button behaviour.
      if (event.key === "Enter" && target instanceof Element && target.closest("button")) return;
      const value = shortcuts[event.key] || event.key;
      if (/^\d$/.test(value) || [".", "+", "-", "*", "/", "%", "equals", "clear", "backspace"].includes(value)) {
        event.preventDefault();
        // Calculator input takes over from a focused button or volume slider so Enter calculates next.
        const active = document.activeElement;
        if (active instanceof HTMLElement && active !== document.body) active.blur();
        dispatch({ type: "input", value });
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function releasePointerFocus(event) {
    // Pointer clicks should not leave a control focused and intercept a later Enter key.
    if (event.detail > 0 && event.target instanceof Element) {
      const button = event.target.closest("button");
      if (button && button === document.activeElement) button.blur();
    }
  }

  return (
    <main className="page" onClick={releasePointerFocus}>
      <Background theme={theme} />
      <div className="app-shell">
        <header className="brand">
          <h1 className="brand-name"><span className="brand-mark"><MoonIcon /></span>SakuraCalc</h1>
          <div className="theme-picker" role="group" aria-label="Choose calculator theme">
            {Object.entries(themes).map(([id, { name }]) => (
              <button key={id} type="button" className={'theme-dot ' + id + (theme === id ? ' active' : '')}
                onClick={() => setTheme(id)} title={name} aria-label={name} aria-pressed={theme === id} />
            ))}
          </div>
        </header>
        <MusicPlayer />
        <section className="calculator" aria-label="Anime calculator">
          <div className="main-panel">
            <div className="screen" role="group" aria-label="Calculator display">
              <span className="screen-mark" aria-hidden="true">月の計算</span>
              <div className="expression">{context || formatExpression(expression) || "Enter a calculation"}</div>
              <div className={revision ? "result pop" : "result"} ref={resultRef}
                title={display} role="status" aria-live="polite" aria-atomic="true"
                tabIndex={display.length > 18 ? 0 : undefined}>
                <span key={revision}>{display}</span>
              </div>
            </div>
            <div className="keypad">
              {keys.map(([label, value, type = "", accessibleName = label]) => (
                <button key={value} type="button" className={'key ' + type}
                  onClick={() => input(value)} aria-label={accessibleName}>{label}</button>
              ))}
            </div>
          </div>
          <aside className="history-panel">
            <div className="history-head">
              <h2 className="history-title">Memory</h2>
              {history.length > 0 && <button type="button" className="clear-history"
                aria-label="Clear calculation history" onClick={() => dispatch({ type: "clearHistory" })}>Clear</button>}
            </div>
            {history.length > 0 ? (
              <div className="history-list">
                {history.map(item => (
                  <button key={item.id} type="button" className="history-item" title="Use this result"
                    onClick={() => dispatch({ type: "restore", item })}>
                    <span className="history-expression">{item.expression}</span>
                    <span className="history-result">= {item.result}</span>
                  </button>
                ))}
              </div>
            ) : <div className="empty-history"><div><HistoryIcon /><p>Your calculations will bloom here.</p></div></div>}
            <div className="shortcut">Keyboard ready · Enter to calculate · Esc to clear</div>
          </aside>
        </section>
      </div>
    </main>
  );
}
