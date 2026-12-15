import assert from "node:assert/strict";
import test from "node:test";
import { setImmediate } from "node:timers/promises";
import { mapConcurrent } from "../src/index.js";

test("a pre-aborted batch starts no work, including empty input", async () => {
  const controller = new AbortController();
  const reason = new Error("already cancelled");
  controller.abort(reason);
  for (const input of [[], [1, 2]]) {
    await assert.rejects(mapConcurrent(input, 2, () => assert.fail("No work expected"), {
      signal: controller.signal
    }), error => error === reason);
  }
});

test("cancellation stops queued work and waits for active workers to settle", async () => {
  const controller = new AbortController();
  const reason = new Error("batch cancelled");
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  const started = [];
  const settled = [];
  const running = mapConcurrent([0, 1, 2, 3], 2, async (value, index, signal) => {
    assert.equal(signal, controller.signal);
    assert.equal(index, value);
    started.push(value);
    await gate;
    settled.push(value);
    return value;
  }, { signal: controller.signal });
  let finished = false;
  running.catch(() => { finished = true; });
  controller.abort(reason);
  await setImmediate();
  assert.equal(finished, false);
  assert.deepEqual(started, [0, 1]);
  release();
  await assert.rejects(running, error => error === reason);
  assert.deepEqual(settled, [0, 1]);
});

test("workers can use the provided signal to stop active work cooperatively", async () => {
  const controller = new AbortController();
  const reason = new Error("stop active work");
  let active = 0;
  const running = mapConcurrent([1, 2, 3], 2, async (_value, _index, signal) => {
    active++;
    try {
      await new Promise((_resolve, reject) => {
        signal.addEventListener("abort", () => reject(signal.reason), { once: true });
      });
    } finally {
      active--;
    }
  }, { signal: controller.signal });
  assert.equal(active, 2);
  controller.abort(reason);
  await assert.rejects(running, error => error === reason);
  assert.equal(active, 0);
});

test("a worker failure observed before cancellation remains the rejection reason", async () => {
  const controller = new AbortController();
  const failure = new Error("worker failed first");
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  const running = mapConcurrent([0, 1, 2], 2, async value => {
    if (value === 0) throw failure;
    await gate;
    return value;
  }, { signal: controller.signal });
  await setImmediate();
  controller.abort(new Error("later cancellation"));
  release();
  await assert.rejects(running, error => error === failure);
});
