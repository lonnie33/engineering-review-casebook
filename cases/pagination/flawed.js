// Intentionally faulty. Review against the requirements before reading the fix.
export async function collectPages(fetchPage) {
  const items = [];
  let cursor;
  do {
    const page = await fetchPage({ cursor });
    items.push(...page.items);
    cursor = page.nextCursor;
  } while (cursor);
  return items;
}
