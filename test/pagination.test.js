import assert from "node:assert/strict";
import test from "node:test";
import { collectPages } from "../src/index.js";
import { collectPages as flawed } from "../cases/pagination/flawed.js";

test("zero and empty-string cursors are not termination sentinels", async () => {
  const pages = new Map([
    [undefined, { items: [1], nextCursor: 0 }],
    [0, { items: [2], nextCursor: "" }],
    ["", { items: [3], nextCursor: null }]
  ]);
  const provider = async ({ cursor }) => pages.get(cursor);
  assert.deepEqual(await flawed(provider), [1]);
  assert.deepEqual(await collectPages(provider), [1, 2, 3]);
});

test("repeated cursors fail instead of looping forever", async () => {
  let calls = 0;
  await assert.rejects(collectPages(async () => {
    calls++;
    return { items: [], nextCursor: "same" };
  }), /repeated cursor/);
  assert.equal(calls, 2);
});

test("independent budgets limit page count and total items", async () => {
  let calls = 0;
  await assert.rejects(collectPages(async () => ({ items: [], nextCursor: ++calls }), {
    maxPages: 2
  }), /maxPages/);
  assert.equal(calls, 2);
  await assert.rejects(collectPages(async () => ({ items: [1, 2] }), {
    maxItems: 1
  }), /maxItems/);
  assert.deepEqual(await collectPages(async () => ({ items: [] }), { maxItems: 0 }), []);
});

test("malformed pages, invalid cursors, and invalid budgets are rejected", async () => {
  await assert.rejects(collectPages(async () => ({ items: "not an array" })), TypeError);
  await assert.rejects(collectPages(async () => ({ items: [], nextCursor: {} })), TypeError);
  await assert.rejects(collectPages(async () => ({ items: [] }), { maxPages: 0 }), RangeError);
  await assert.rejects(collectPages(async () => ({ items: [] }), { maxItems: -1 }), RangeError);
});

test("cancellation is passed through and checked after a provider returns", async () => {
  const controller = new AbortController();
  const reason = new Error("stop pagination");
  await assert.rejects(collectPages(async ({ signal }) => {
    assert.equal(signal, controller.signal);
    controller.abort(reason);
    return { items: [1], nextCursor: "next" };
  }, { signal: controller.signal }), error => error === reason);
});
