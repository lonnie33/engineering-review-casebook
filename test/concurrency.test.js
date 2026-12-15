import assert from "node:assert/strict";
import test from "node:test";
import { setImmediate } from "node:timers/promises";
import { mapConcurrent } from "../src/index.js";
import { mapConcurrent as flawed } from "../cases/concurrency/flawed.js";

test("the faulty version starts more work than the requested limit", async () => {
  let active = 0;
  let peak = 0;
  await flawed([1, 2, 3], 1, async () => {
    active++;
    peak = Math.max(peak, active);
    await setImmediate();
    active--;
  });
  assert.equal(peak, 3);
});

test("bounds active workers while processing every item", async () => {
  let active = 0;
  let peak = 0;
  const result = await mapConcurrent([1, 2, 3, 4, 5], 2, async value => {
    active++;
    peak = Math.max(peak, active);
    await setImmediate();
    active--;
    return value * 2;
  });
  assert.deepEqual(result, [2, 4, 6, 8, 10]);
  assert.equal(peak, 2);
  assert.equal(active, 0);
});

test("out-of-order completion preserves input order", async () => {
  let releaseFirst;
  const gate = new Promise(resolve => { releaseFirst = resolve; });
  const completed = [];
  const result = await mapConcurrent([1, 2], 2, async value => {
    if (value === 1) await gate;
    completed.push(value);
    if (value === 2) releaseFirst();
    return value * 10;
  });
  assert.deepEqual(completed, [2, 1]);
  assert.deepEqual(result, [10, 20]);
});

test("failure stops new work and waits for active work before rejecting", async () => {
  const started = [];
  const settled = [];
  const failure = new Error("worker failed");
  await assert.rejects(mapConcurrent([0, 1, 2, 3], 2, async value => {
    started.push(value);
    if (value === 0) throw failure;
    await setImmediate();
    settled.push(value);
    return value;
  }), error => error === failure);
  assert.deepEqual(started, [0, 1]);
  assert.deepEqual(settled, [1]);
});

test("empty input does not invoke workers and invalid limits fail", async () => {
  assert.deepEqual(await mapConcurrent([], 2, () => assert.fail("No work expected")), []);
  for (const concurrency of [0, -1, 1.5, Infinity]) {
    await assert.rejects(mapConcurrent([1], concurrency, () => 1), RangeError);
  }
  await assert.rejects(mapConcurrent([1], 1, null), TypeError);
});
