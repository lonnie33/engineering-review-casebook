export async function* iteratePages(fetchPage, {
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

  let totalItems = 0;
  const visited = new Set();
  let cursor;
  for (let count = 0; count < maxPages; count++) {
    signal?.throwIfAborted();
    const page = await fetchPage({ cursor, signal });
    signal?.throwIfAborted();
    if (!page || !Array.isArray(page.items)) throw new TypeError("A page must contain an items array");
    if (page.items.length > maxItems - totalItems) {
      throw new RangeError("Pagination exceeded maxItems");
    }
    const next = page.nextCursor;
    if (next != null && typeof next !== "string" && !(typeof next === "number" && Number.isFinite(next))) {
      throw new TypeError("A cursor must be a string, a finite number, or null");
    }
    if (next != null && visited.has(next)) throw new Error("Pagination returned a repeated cursor");
    if (next != null) visited.add(next);
    totalItems += page.items.length;
    yield Array.from(page.items);
    if (next == null) return;
    cursor = next;
  }
  throw new RangeError("Pagination exceeded maxPages");
}

export async function collectPages(fetchPage, options) {
  const items = [];
  for await (const batch of iteratePages(fetchPage, options)) {
    for (const item of batch) items.push(item);
  }
  return items;
}
