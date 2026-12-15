export async function collectPages(fetchPage, {
  maxPages = 100,
  maxItems = 10000,
  signal
} = {}) {
  if (typeof fetchPage !== "function") throw new TypeError("fetchPage must be a function");
  if (!Number.isSafeInteger(maxPages) || maxPages < 1) {
    throw new RangeError("maxPages must be a positive safe integer");
  }
  if (!Number.isSafeInteger(maxItems) || maxItems < 0) {
    throw new RangeError("maxItems must be a non-negative safe integer");
  }

  const items = [];
  const visited = new Set();
  let cursor;
  for (let count = 0; count < maxPages; count++) {
    signal?.throwIfAborted();
    const page = await fetchPage({ cursor, signal });
    signal?.throwIfAborted();
    if (!page || !Array.isArray(page.items)) throw new TypeError("A page must contain an items array");
    if (page.items.length > maxItems - items.length) {
      throw new RangeError("Pagination exceeded maxItems");
    }
    for (const item of page.items) items.push(item);

    const next = page.nextCursor;
    if (next == null) return items;
    if (typeof next !== "string" && !(typeof next === "number" && Number.isFinite(next))) {
      throw new TypeError("A cursor must be a string, a finite number, or null");
    }
    if (visited.has(next)) throw new Error("Pagination returned a repeated cursor");
    visited.add(next);
    cursor = next;
  }
  throw new RangeError("Pagination exceeded maxPages");
}
