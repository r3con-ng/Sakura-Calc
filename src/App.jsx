import React, { useEffect, useMemo, useReducer, useState } from "react";
import { calculatorReducer, initialState, formatExpression } from "./calculator.js";
import MusicPlayer from "./MusicPlayer.jsx";

    const h = React.createElement;

    const keyRows = [
      [
        { label: "AC", value: "clear", type: "utility clear" },
        { label: "⌫", value: "backspace", type: "utility" },
        { label: "%", value: "%", type: "utility" },
        { label: "÷", value: "/", type: "operator" }
      ],
      [
        { label: "7", value: "7" },
        { label: "8", value: "8" },
        { label: "9", value: "9" },
        { label: "×", value: "*", type: "operator" }
      ],
      [
        { label: "4", value: "4" },
        { label: "5", value: "5" },
        { label: "6", value: "6" },
        { label: "−", value: "-", type: "operator" }
      ],
      [
        { label: "1", value: "1" },
        { label: "2", value: "2" },
        { label: "3", value: "3" },
        { label: "+", value: "+", type: "operator" }
      ],
      [
        { label: "±", value: "negate", type: "utility" },
        { label: "0", value: "0" },
        { label: ".", value: "." },
        { label: "=", value: "equals", type: "equals" }
      ]
    ];

    function MoonIcon() {
      return h(
        "svg",
        { viewBox: "0 0 24 24", fill: "none", "aria-hidden": "true" },
        h("path", {
          d: "M20.2 15.2A8.8 8.8 0 0 1 8.8 3.8 8.9 8.9 0 1 0 20.2 15.2Z",
          stroke: "currentColor",
          strokeWidth: "1.8",
          strokeLinecap: "round",
          strokeLinejoin: "round"
        }),
        h("path", {
          d: "m16.6 4.3.45 1.05 1.05.45-1.05.45-.45 1.05-.45-1.05-1.05-.45 1.05-.45.45-1.05Z",
          fill: "currentColor"
        })
      );
    }

    function HistoryIcon() {
      return h(
        "svg",
        { viewBox: "0 0 24 24", fill: "none", "aria-hidden": "true" },
        h("path", {
          d: "M4.5 8.5V4.8m0 0h3.7m-3.7 0A8.8 8.8 0 1 1 3.2 14",
          stroke: "currentColor",
          strokeWidth: "1.6",
          strokeLinecap: "round",
          strokeLinejoin: "round"
        }),
        h("path", {
          d: "M12 7.5V12l3 2",
          stroke: "currentColor",
          strokeWidth: "1.6",
          strokeLinecap: "round"
        })
      );
    }

    function Background() {
      const petals = useMemo(
        () =>
          Array.from({ length: 17 }, (_, i) => ({
            left: `${(i * 17 + 7) % 100}%`,
            duration: `${8 + (i % 5) * 1.5}s`,
            delay: `${-(i * 1.37)}s`,
            scale: 0.65 + (i % 4) * 0.14
          })),
        []
      );

      const stars = useMemo(
        () =>
          Array.from({ length: 13 }, (_, i) => ({
            left: `${(i * 29 + 5) % 96}%`,
            top: `${(i * 37 + 9) % 86}%`,
            delay: `${(i % 6) * 0.4}s`
          })),
        []
      );

      return h(
        React.Fragment,
        null,
        h("div", { className: "noise" }),
        h("div", { className: "moon" }),
        h(
          "div",
          { className: "petals", "aria-hidden": "true" },
          petals.map((petal, i) =>
            h("span", {
              className: "petal",
              key: i,
              style: {
                left: petal.left,
                animationDuration: petal.duration,
                animationDelay: petal.delay,
                transform: `scale(${petal.scale})`
              }
            })
          )
        ),
        stars.map((star, i) =>
          h("span", {
            className: "star",
            key: `star-${i}`,
            "aria-hidden": "true",
            style: {
              left: star.left,
              top: star.top,
              animationDelay: star.delay
            }
          })
        )
      );
    }

    function ThemePicker({ theme, setTheme }) {
      const themes = [
        { id: "sakura", name: "Sakura night" },
        { id: "ocean", name: "Ocean spirit" },
        { id: "sunset", name: "Sunset flame" }
      ];

      return h(
        "div",
        { className: "theme-picker", "aria-label": "Choose calculator theme" },
        themes.map((item) =>
          h("button", {
            key: item.id,
            className: `theme-dot ${item.id} ${theme === item.id ? "active" : ""}`,
            onClick: () => setTheme(item.id),
            title: item.name,
            "aria-label": item.name,
            "aria-pressed": theme === item.id
          })
        )
      );
    }

    function App() {
      const [state, dispatch] = useReducer(calculatorReducer, initialState);
      const { expression, display, history, context, revision } = state;
      const [theme, setTheme] = useState("sakura");
      const handleInput = (value) => dispatch({ type: "input", value });

      useEffect(() => {
        document.body.dataset.theme = theme;
      }, [theme]);

      useEffect(() => {
        function onKeyDown(event) {
          if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing ||
              event.target instanceof Element && event.target.closest("input, textarea, select, [contenteditable]")) return;
          if (event.key === "Enter" && event.target instanceof Element &&
              event.target.closest("button:focus-visible")) return;
          const keyMap = { Enter: "equals", "=": "equals", Escape: "clear",
            Backspace: "backspace", Delete: "clear", x: "*", X: "*" };
          const mapped = keyMap[event.key] || event.key;
          if (/^\d$/.test(mapped) || [".", "+", "-", "*", "/", "%", "equals", "clear", "backspace"].includes(mapped)) {
            event.preventDefault();
            dispatch({ type: "input", value: mapped });
          }
        }
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
      }, []);

      return h(
        "main",
        { className: "page" },
        h(Background),
        h(
          "div",
          { className: "app-shell" },
          h(
            "header",
            { className: "brand" },
            h(
              "h1",
              { className: "brand-name" },
              h("span", { className: "brand-mark" }, h(MoonIcon)),
              "SakuraCalc"
            ),
            h(ThemePicker, { theme, setTheme })
          ),
          h(MusicPlayer),
          h(
            "section",
            { className: "calculator", "aria-label": "Anime calculator" },
            h(
              "div",
              { className: "main-panel" },
              h(
                "div",
                {
                  className: "screen",
                  role: "status",
                  "aria-live": "polite",
                  "aria-label": `Current value ${display}`
                },
                h(
                  "div",
                  { className: "expression" },
                  context || formatExpression(expression) || "Ready when you are"
                ),
                h(
                  "div",
                  { className: revision ? "result pop" : "result", key: revision, title: display },
                  display
                )
              ),
              h(
                "div",
                { className: "keypad" },
                keyRows.flat().map((key, index) =>
                  h(
                    "button",
                    {
                      key: `${key.value}-${index}`,
                      className: `key ${key.type || ""}`,
                      onClick: () => handleInput(key.value),
                      "aria-label":
                        key.value === "backspace"
                          ? "Backspace"
                          : key.value === "clear"
                          ? "Clear all"
                          : key.value === "negate"
                          ? "Toggle positive or negative"
                          : key.value === "equals"
                          ? "Calculate"
                          : key.label
                    },
                    key.label
                  )
                )
              )
            ),
            h(
              "aside",
              { className: "history-panel" },
              h(
                "div",
                { className: "history-head" },
                h("h2", { className: "history-title" }, "Memory"),
                history.length > 0 &&
                  h(
                    "button",
                    {
                      className: "clear-history",
                      onClick: () => dispatch({ type: "clearHistory" }),
                      "aria-label": "Clear calculation history"
                    },
                    "Clear"
                  )
              ),
              history.length
                ? h(
                    "div",
                    { className: "history-list" },
                    history.map((item) =>
                      h(
                        "button",
                        {
                          className: "history-item",
                          key: item.id,
                          onClick: () => dispatch({ type: "restore", item }),
                          title: "Use this result"
                        },
                        h("span", { className: "history-expression" }, item.expression),
                        h("span", { className: "history-result" }, `= ${item.result}`)
                      )
                    )
                  )
                : h(
                    "div",
                    { className: "empty-history" },
                    h(
                      "div",
                      null,
                      h(HistoryIcon),
                      h("p", null, "Your calculations will bloom here.")
                    )
                  ),
              h(
                "div",
                { className: "shortcut" },
                "Keyboard ready · Enter to calculate · Esc to clear"
              )
            )
          )
        )
      );
    }

    export default App;
