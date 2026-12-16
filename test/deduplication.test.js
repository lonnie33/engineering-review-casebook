import assert from "node:assert/strict";
import test from "node:test";
import { createSingleFlight } from "../src/index.js";
import { createSingleFlight as flawed } from "../cases/deduplication/flawed.js";

test("the flawed version caches a transient rejection and prevents recovery", async () => {
  let calls = 0;
  const run = flawed(async () => { if (++calls === 1) throw new Error("transient"); return 42; });
  await assert.rejects(run("key"), /transient/);
  await assert.rejects(run("key"), /transient/);
  assert.equal(calls, 1);
});

test("concurrent same-key callers share one promise and one invocation", async () => {
  let calls = 0;
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  const run = createSingleFlight(async key => { calls++; await gate; return key; });
  const first = run("key");
  const second = run("key");
  assert.equal(first, second);
  await Promise.resolve();
  assert.equal(calls, 1);
  release();
  assert.deepEqual(await Promise.all([first, second]), ["key", "key"]);
});

test("successful results are not cached after settlement", async () => {
  let calls = 0;
  const run = createSingleFlight(() => ++calls);
  assert.equal(await run("key"), 1);
  assert.equal(await run("key"), 2);
});

test("rejected work is evicted and can recover with the original error preserved", async () => {
  const failure = new Error("transient");
  let calls = 0;
  const run = createSingleFlight(async () => { if (++calls === 1) throw failure; return 42; });
  const first = run("key");
  assert.equal(run("key"), first);
  await assert.rejects(first, error => error === failure);
  assert.equal(await run("key"), 42);
});

test("different keys run independently and retain Map key semantics", async () => {
  const seen = [];
  const run = createSingleFlight(key => { seen.push(key); return key; });
  const object = {};
  const results = await Promise.all([run(1), run("1"), run(object), run(object), run({})]);
  assert.equal(seen.length, 4);
  assert.equal(results[2], object);
  assert.equal(results[3], object);
});

test("synchronous throws become shared rejections and are evicted", async () => {
  const failure = new Error("sync failure");
  let calls = 0;
  const run = createSingleFlight(() => { calls++; throw failure; });
  const first = run("key");
  assert.equal(run("key"), first);
  await assert.rejects(first, error => error === failure);
  await assert.rejects(run("key"), error => error === failure);
  assert.equal(calls, 2);
});

test("rejects an invalid worker at construction", () => {
  assert.throws(() => createSingleFlight(null), TypeError);
});
