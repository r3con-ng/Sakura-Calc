import test from "node:test";
import assert from "node:assert/strict";
import { calculate, calculatorReducer, initialState } from "../src/calculator.js";

const input = (...values) => values.reduce((state, value) =>
  calculatorReducer(state, { type: "input", value }), initialState);

test("precedence, negative operands and scientific notation", () => {
  assert.equal(calculate("2+3*4"), 14);
  assert.equal(calculate("-3+2"), -1);
  assert.equal(calculate("2*-3-4"), -10);
  assert.equal(calculate("5--3"), 8);
  assert.equal(calculate("1e-8*2"), 2e-8);
  assert.equal(calculate("5.+2"), 7);
});
test("rejects divide by zero, invalid and non-finite expressions", () => {
  for (const text of ["1/0", "1+", "2x3", "1.2.3", "1e308*2"]) assert.throws(() => calculate(text));
});
test("sign toggle distinguishes binary minus", () => {
  assert.equal(input("5","-","3","negate","equals").display, "8");
  assert.equal(input("5","-","3","%","equals").display, "4.97");
  assert.equal(input("2","*","-","3","equals").display, "-6");
  assert.equal(input("negate",".","5","equals").display, "-0.5");
});
test("decimal, errors and chained results", () => {
  assert.equal(input("5",".","equals").display, "5");
  assert.equal(input("1","/","0","equals","4","equals").display, "4");
  assert.equal(input("0",".","1","+","0",".","2","equals").display, "0.3");
  const state = input("1","/","1","0","0","0","0","0","0","0","0","0","equals","*","2","equals");
  assert.equal(Number(state.expression), 2e-9);
});
test("restoring history displays the correct original expression", () => {
  const state = input("1","+","2","equals","4","+","5","equals");
  const restored = calculatorReducer(state, { type: "restore", item: state.history[1] });
  assert.equal(restored.display, "3");
  assert.equal(restored.context, "1 + 2 =");
  assert.equal(calculatorReducer(restored, { type: "clearHistory" }).context, "1 + 2 =");
});
