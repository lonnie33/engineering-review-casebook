import assert from "node:assert/strict";
import test from "node:test";
import { sumMoney } from "../src/index.js";
import { sumMoney as flawed } from "../cases/money/flawed.js";

test("preserves fractional amounts beyond Number's safe integer range", () => {
  const entries = [
    { currency: "USD", amount: "9007199254740991.01" },
    { currency: "USD", amount: "0.01" }
  ];
  assert.notDeepEqual(flawed(entries), { USD: "9007199254740991.02" });
  assert.deepEqual(sumMoney(entries), { USD: "9007199254740991.02" });
});

test("groups currencies without converting or mixing them", () => {
  assert.deepEqual(sumMoney([
    { currency: "USD", amount: "0.1" },
    { currency: "EUR", amount: "12.30" },
    { currency: "USD", amount: "0.20" }
  ]), { USD: "0.30", EUR: "12.30" });
});

test("handles negative totals and normalizes negative zero", () => {
  assert.deepEqual(sumMoney([
    { currency: "USD", amount: "1.20" },
    { currency: "USD", amount: "-2.21" },
    { currency: "EUR", amount: "-0.00" }
  ]), { USD: "-1.01", EUR: "0.00" });
});

test("rejects numeric inputs, implicit rounding, and invalid currency labels", () => {
  for (const amount of [0.1, "1.001", "1e3", "NaN", ".5", "1.", " 1.00"]) {
    assert.throws(() => sumMoney([{ currency: "USD", amount }]), TypeError);
  }
  assert.throws(() => sumMoney([{ currency: "usd", amount: "1" }]), TypeError);
  assert.throws(() => sumMoney([{ currency: new String("USD"), amount: "1" }]), TypeError);
  assert.throws(() => sumMoney([null]), TypeError);
});

test("empty input has no invented currency totals", () => {
  assert.deepEqual(sumMoney([]), {});
});
