export async function mapConcurrent(items, concurrency, worker, { signal } = {}) {
  if (!Array.isArray(items)) throw new TypeError("items must be an array");
  if (!Number.isSafeInteger(concurrency) || concurrency < 1) {
    throw new RangeError("concurrency must be a positive safe integer");
  }
  if (typeof worker !== "function") throw new TypeError("worker must be a function");
  signal?.throwIfAborted();
  const input = Array.from(items);
  const results = new Array(input.length);
  let nextIndex = 0;
  let failed = false;
  let firstError;

  function stop(reason) {
    if (!failed) firstError = reason;
    failed = true;
  }
  const onAbort = () => stop(signal.reason);
  signal?.addEventListener("abort", onAbort, { once: true });

  async function runWorker() {
    while (!failed) {
      const index = nextIndex++;
      if (index >= input.length) return;
      try {
        results[index] = await worker(input[index], index, signal);
      } catch (error) {
        stop(error);
      }
    }
  }

  try {
    await Promise.all(Array.from({ length: Math.min(concurrency, input.length) }, runWorker));
  } finally {
    signal?.removeEventListener("abort", onAbort);
  }
  if (failed) throw firstError;
  return results;
}
