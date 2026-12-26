const numberPattern = /-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/iy;
const globalNumberPattern = /-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/gi;
const trailingPattern = /(^|[+*/-])(-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)$/i;
const operators = ["+", "-", "*", "/"];

export function formatExpression(value) {
  return value.replace(globalNumberPattern, match => {
    const number = Number(match);
    if (Object.is(number, -0)) return "-0";
    return Number.isFinite(number) ? normalizeResult(number) : match;
  }).replace(/([eE][+-]?\d+)|([+*/-])/g, (_, exponent, op) =>
    exponent || " " + ({ "*": "×", "/": "÷", "-": "−", "+": "+" }[op]) + " "
  ).replace(/\s+/g, " ").trim();
}

export function normalizeResult(value) {
  if (!Number.isFinite(value)) throw new Error("Non-finite result");
  const rounded = Number(value.toPrecision(12));
  return String(Number.isFinite(rounded) ? rounded : value);
}

export function formatNumber(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return "Error";
  if (Object.is(number, -0)) return "0";
  if (Math.abs(number) >= 1e12 || (number !== 0 && Math.abs(number) < 1e-8)) {
    return number.toExponential(11).replace(/\.?0+e/, "e");
  }
  return number.toLocaleString("en-US", { maximumSignificantDigits: 12 });
}

export function calculate(expression) {
  let index = 0;
  const values = [];
  const ops = [];
  const precedence = { "+": 1, "-": 1, "*": 2, "/": 2 };
  function apply() {
    const op = ops.pop();
    const b = values.pop();
    const a = values.pop();
    if (a === undefined || b === undefined) throw new Error("Incomplete expression");
    if (op === "/" && b === 0) throw new Error("Division by zero");
    const result = op === "+" ? a + b : op === "-" ? a - b : op === "*" ? a * b : a / b;
    if (!Number.isFinite(result)) throw new Error("Non-finite result");
    values.push(result);
  }
  if (!expression) throw new Error("Empty expression");
  while (index < expression.length) {
    numberPattern.lastIndex = index;
    const match = numberPattern.exec(expression);
    if (!match) throw new Error("Invalid number");
    const number = Number(match[0]);
    if (!Number.isFinite(number)) throw new Error("Non-finite operand");
    values.push(number);
    index = numberPattern.lastIndex;
    if (index === expression.length) break;
    const op = expression[index++];
    if (!operators.includes(op) || index === expression.length) throw new Error("Invalid expression");
    while (ops.length && precedence[ops.at(-1)] >= precedence[op]) apply();
    ops.push(op);
  }
  while (ops.length) apply();
  if (values.length !== 1) throw new Error("Invalid expression");
  return values[0];
}

function lastNumber(expression) {
  const match = expression.match(trailingPattern);
  return match ? { value: match[2], start: match.index + match[1].length } : null;
}

export const initialState = {
  expression: "", display: "0", history: [], completed: false, error: false,
  context: "", revision: 0, nextId: 1
};

function edited(state, expression) {
  return { ...state, expression, display: formatExpression(expression) || "0", completed: false, error: false, context: "" };
}

export function calculatorReducer(state, action) {
  if (action.type === "clearHistory") return { ...state, history: [] };
  if (action.type === "restore") {
    const item = action.item;
    return { ...state, expression: item.rawResult, display: item.result, context: item.expression + " =", completed: true, error: false, revision: state.revision + 1 };
  }
  const value = action.value;
  if (value === "clear") return edited(state, "");
  if (value === "backspace") {
    const last = lastNumber(state.expression);
    // A generated scientific-notation operand has no exponent editor.
    return edited(state, state.completed ? "" : last && /e/i.test(last.value)
      ? state.expression.slice(0, last.start) : state.expression.slice(0, -1));
  }
  if (value === "equals") {
    if (!lastNumber(state.expression) || state.error || state.completed) return state;
    try {
      // Keep full floating-point precision for chained calculations and history
      // restores; display and expression text stay rounded to 12 significant digits.
      const value = calculate(state.expression);
      const rawResult = String(value);
      const result = formatNumber(value);
      const expression = formatExpression(state.expression);
      const item = { id: state.nextId, expression, rawResult, result };
      return { ...state, expression: rawResult, display: result, context: expression + " =",
        completed: true, error: false, revision: state.revision + 1, nextId: state.nextId + 1,
        history: [item, ...state.history].slice(0, 8) };
    } catch {
      return { ...state, display: "Error", context: formatExpression(state.expression), completed: true, error: true, revision: state.revision + 1 };
    }
  }
  if (state.error && !/^\d$|^\.$/.test(value)) return state;
  let expression = state.error ? "" : state.expression;
  let current = lastNumber(expression);
  if (value === "negate") {
    if (!current) {
      if (!expression || /[+*/-]$/.test(expression)) {
        if (expression === "-" || /[+*/-]-$/.test(expression)) return edited(state, expression.slice(0, -1));
        return edited(state, expression + "-");
      }
      return state;
    }
    const next = current.value.startsWith("-") ? current.value.slice(1) : "-" + current.value;
    return edited(state, expression.slice(0, current.start) + next);
  }
  if (value === "%") {
    if (!current) return state;
    return edited(state, expression.slice(0, current.start) + String(Number(current.value) / 100));
  }
  if (operators.includes(value)) {
    if (!expression || expression === "-") return value === "-" ? edited(state, "-") : state;
    if (current) return edited(state, expression + value);
    if (value === "-" && /[+*/-]$/.test(expression) && !/[+*/-]-$/.test(expression)) return edited(state, expression + "-");
    return edited(state, expression.replace(/[+*/-]+$/, value));
  }
  if (state.completed) { expression = ""; current = null; }
  // Replace generated exponential operands rather than accidentally editing the exponent.
  if (current && /e/i.test(current.value) && /^\d$|^\.$/.test(value)) {
    expression = expression.slice(0, current.start);
    current = null;
  }
  if (expression.length >= 160) return state;
  if (value === ".") {
    if (current && /[.e]/i.test(current.value)) return state;
    return edited(state, expression + (current ? "." : "0."));
  }
  if (/^\d$/.test(value)) {
    if (current && /^-?0$/.test(current.value)) return edited(state, expression.slice(0, -1) + value);
    return edited(state, expression + value);
  }
  return state;
}
