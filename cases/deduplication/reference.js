/** Share only active work for an exact Map key; never cache settled results. */
export function createSingleFlight(worker) {
  if (typeof worker !== "function") throw new TypeError("worker must be a function");
  const active = new Map();
  return function run(key) {
    if (active.has(key)) return active.get(key);
    // Defer invocation until the shared promise is registered, including sync throws.
    const shared = Promise.resolve().then(() => worker(key)).finally(() => {
      if (active.get(key) === shared) active.delete(key);
    });
    active.set(key, shared);
    return shared;
  };
}
