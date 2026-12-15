export async function mapConcurrent(items, concurrency, worker) {
  if (!Array.isArray(items)) throw new TypeError("items must be an array");
  if (!Number.isSafeInteger(concurrency) || concurrency < 1) {
    throw new RangeError("concurrency must be a positive safe integer");
  }
  if (typeof worker !== "function") throw new TypeError("worker must be a function");
  const input = Array.from(items);
  const results = new Array(input.length);
  let nextIndex = 0;
  let failed = false;
  let firstError;

  async function runWorker() {
    while (!failed) {
      const index = nextIndex++;
      if (index >= input.length) return;
      try {
        results[index] = await worker(input[index], index);
      } catch (error) {
        if (!failed) firstError = error;
        failed = true;
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, input.length) }, runWorker));
  if (failed) throw firstError;
  return results;
}
