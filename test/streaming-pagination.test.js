import assert from "node:assert/strict";
import test from "node:test";
import { iteratePages } from "../src/index.js";

test("requests pages lazily and stops fetching when the consumer breaks", async () => {
  let calls = 0;
  const pages = iteratePages(async () => ({ items: [++calls], nextCursor: calls }));
  assert.equal(calls, 0);
  for await (const batch of pages) {
    assert.deepEqual(batch, [1]);
    break;
  }
  assert.equal(calls, 1);
});

test("yields independent batches and retains valid falsy cursors", async () => {
  const seen = [];
  const batches = [];
  for await (const batch of iteratePages(async ({ cursor }) => {
    seen.push(cursor);
    return cursor === undefined ? { items: [1], nextCursor: 0 }
      : cursor === 0 ? { items: [], nextCursor: "" } : { items: [2] };
  })) batches.push(batch);
  assert.deepEqual(seen, [undefined, 0, ""]);
  assert.deepEqual(batches, [[1], [], [2]]);
});

test("consumer mutations cannot change the item budget or provider arrays", async () => {
  const items = [1];
  let calls = 0;
  const pages = iteratePages(async () => ({ items, nextCursor: ++calls }), { maxItems: 1 });
  const first = await pages.next();
  first.value.length = 0;
  assert.deepEqual(items, [1]);
  await assert.rejects(pages.next(), /maxItems/);
});

test("checks cancellation between consumer requests without another fetch", async () => {
  const controller = new AbortController();
  const reason = new Error("consumer stopped");
  let calls = 0;
  const pages = iteratePages(async ({ signal }) => {
    assert.equal(signal, controller.signal);
    return { items: [++calls], nextCursor: calls };
  }, { signal: controller.signal });
  await pages.next();
  controller.abort(reason);
  await assert.rejects(pages.next(), error => error === reason);
  assert.equal(calls, 1);
});

test("enforces page budgets and rejects invalid cursors before yielding a batch", async () => {
  const pages = iteratePages(async () => ({ items: [1], nextCursor: "next" }), { maxPages: 1 });
  assert.deepEqual((await pages.next()).value, [1]);
  await assert.rejects(pages.next(), /maxPages/);
  await assert.rejects(iteratePages(async () => ({ items: [1], nextCursor: {} })).next(), TypeError);
});
