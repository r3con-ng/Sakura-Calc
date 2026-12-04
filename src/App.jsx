import React, { useCallback, useEffect, useMemo, useState } from "react";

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

    function formatExpression(value) {
      return value
        .replace(/\*/g, " × ")
        .replace(/\//g, " ÷ ")
        .replace(/\+/g, " + ")
        .replace(/-/g, " − ")
        .replace(/\s+/g, " ")
        .trim();
    }

    function formatNumber(value) {
      if (!Number.isFinite(value)) return "Error";
      if (Math.abs(value) > 999999999999 || (Math.abs(value) < 0.00000001 && value !== 0)) {
        return value.toExponential(7).replace(/\.?0+e/, "e");
      }
      return Number(value.toFixed(10)).toLocaleString("en-US", {
        maximumFractionDigits: 10,
        useGrouping: true
      });
    }

    function tokenize(expression) {
      const tokens = [];
      let number = "";

      for (let i = 0; i < expression.length; i += 1) {
        const char = expression[i];

        if (/\d|\./.test(char)) {
          number += char;
          continue;
        }

        if (number) {
          if (!/^\d*\.?\d+$/.test(number)) throw new Error("Invalid number");
          tokens.push(Number(number));
          number = "";
        }

        if ("+-*/".includes(char)) {
          const previous = tokens[tokens.length - 1];
          const unaryMinus = char === "-" && (tokens.length === 0 || typeof previous === "string");

          if (unaryMinus) {
            number = "-";
          } else {
            tokens.push(char);
          }
        }
      }

      if (number) {
        if (number === "-" || !/^-?\d*\.?\d+$/.test(number)) throw new Error("Invalid number");
        tokens.push(Number(number));
      }

      return tokens;
    }

    function calculate(expression) {
      const tokens = tokenize(expression);
      if (!tokens.length) return 0;

      const output = [];
      const operators = [];
      const precedence = { "+": 1, "-": 1, "*": 2, "/": 2 };

      tokens.forEach((token) => {
        if (typeof token === "number") {
          output.push(token);
          return;
        }

        while (
          operators.length &&
          precedence[operators[operators.length - 1]] >= precedence[token]
        ) {
          output.push(operators.pop());
        }
        operators.push(token);
      });

      while (operators.length) output.push(operators.pop());

      const stack = [];
      output.forEach((token) => {
        if (typeof token === "number") {
          stack.push(token);
          return;
        }

        const b = stack.pop();
        const a = stack.pop();
        if (a === undefined || b === undefined) throw new Error("Incomplete expression");

        if (token === "+") stack.push(a + b);
        if (token === "-") stack.push(a - b);
        if (token === "*") stack.push(a * b);
        if (token === "/") {
          if (b === 0) throw new Error("Division by zero");
          stack.push(a / b);
        }
      });

      if (stack.length !== 1) throw new Error("Invalid expression");
      return stack[0];
    }

    function findCurrentNumber(expression) {
      const match = expression.match(/-?\d*\.?\d*$/);
      return match ? match[0] : "";
    }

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
      const [expression, setExpression] = useState("");
      const [display, setDisplay] = useState("0");
      const [history, setHistory] = useState([]);
      const [theme, setTheme] = useState("sakura");
      const [justCalculated, setJustCalculated] = useState(false);
      const [animateResult, setAnimateResult] = useState(false);

      useEffect(() => {
        document.body.dataset.theme = theme;
      }, [theme]);

      const triggerResultAnimation = useCallback(() => {
        setAnimateResult(false);
        requestAnimationFrame(() => setAnimateResult(true));
        window.setTimeout(() => setAnimateResult(false), 320);
      }, []);

      const evaluate = useCallback(() => {
        if (!expression || /[+\-*/]$/.test(expression)) return;

        try {
          const result = calculate(expression);
          const formatted = formatNumber(result);

          setHistory((items) =>
            [
              {
                id: Date.now(),
                expression: formatExpression(expression),
                rawResult: String(Number(result.toFixed(10))),
                result: formatted
              },
              ...items
            ].slice(0, 8)
          );

          setDisplay(formatted);
          setExpression(String(Number(result.toFixed(10))));
          setJustCalculated(true);
          triggerResultAnimation();
        } catch {
          setDisplay("Error");
          setJustCalculated(true);
          triggerResultAnimation();
        }
      }, [expression, triggerResultAnimation]);

      const handleInput = useCallback(
        (value) => {
          if (value === "clear") {
            setExpression("");
            setDisplay("0");
            setJustCalculated(false);
            return;
          }

          if (value === "backspace") {
            if (justCalculated) {
              setExpression("");
              setDisplay("0");
              setJustCalculated(false);
              return;
            }

            setExpression((current) => {
              const next = current.slice(0, -1);
              setDisplay(next ? formatExpression(next) : "0");
              return next;
            });
            return;
          }

          if (value === "equals") {
            evaluate();
            return;
          }

          if (value === "negate") {
            if (!expression) {
              setExpression("-");
              setDisplay("−");
              return;
            }

            const match = expression.match(/(-?\d*\.?\d+)$/);
            if (!match) return;

            const currentNumber = match[0];
            const index = expression.length - currentNumber.length;
            const toggled = currentNumber.startsWith("-")
              ? currentNumber.slice(1)
              : `-${currentNumber}`;
            const next = expression.slice(0, index) + toggled;

            setExpression(next);
            setDisplay(formatExpression(next));
            setJustCalculated(false);
            return;
          }

          if (value === "%") {
            const match = expression.match(/(-?\d*\.?\d+)$/);
            if (!match) return;

            const currentNumber = Number(match[0]);
            const percentage = String(Number((currentNumber / 100).toFixed(10)));
            const next =
              expression.slice(0, expression.length - match[0].length) + percentage;

            setExpression(next);
            setDisplay(formatExpression(next));
            setJustCalculated(false);
            return;
          }

          const isOperator = ["+", "-", "*", "/"].includes(value);

          setExpression((current) => {
            let next = current;

            if (justCalculated && !isOperator) {
              next = "";
            }

            if (isOperator) {
              if (!next && value !== "-") return next;
              if (/[+\-*/]$/.test(next)) {
                next = next.slice(0, -1) + value;
              } else {
                next += value;
              }
            } else if (value === ".") {
              const currentNumber = findCurrentNumber(next);
              if (currentNumber.includes(".")) return next;
              next += currentNumber === "" || currentNumber === "-" ? "0." : ".";
            } else {
              const currentNumber = findCurrentNumber(next);
              if (currentNumber === "0") {
                next = next.slice(0, -1) + value;
              } else {
                next += value;
              }
            }

            setDisplay(formatExpression(next) || "0");
            return next;
          });

          setJustCalculated(false);
        },
        [evaluate, expression, justCalculated]
      );

      useEffect(() => {
        function onKeyDown(event) {
          const keyMap = {
            Enter: "equals",
            "=": "equals",
            Escape: "clear",
            Backspace: "backspace",
            Delete: "clear",
            x: "*",
            X: "*"
          };

          const mapped = keyMap[event.key] || event.key;
          const valid = /^\d$/.test(mapped) || [".", "+", "-", "*", "/", "%"].includes(mapped);

          if (valid || ["equals", "clear", "backspace"].includes(mapped)) {
            event.preventDefault();
            handleInput(mapped);
          }
        }

        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
      }, [handleInput]);

      function restoreHistory(item) {
        setExpression(item.rawResult);
        setDisplay(item.result);
        setJustCalculated(true);
        triggerResultAnimation();
      }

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
                  justCalculated && history[0]
                    ? history[0].expression + " ="
                    : formatExpression(expression) || "Ready when you are"
                ),
                h(
                  "div",
                  { className: `result ${animateResult ? "pop" : ""}` },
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
                      onClick: () => setHistory([]),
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
                          onClick: () => restoreHistory(item),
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
