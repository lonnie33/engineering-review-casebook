// Intentionally faulty: settled promises are cached forever, including failures.
export function createSingleFlight(worker) {
  const cache = new Map();
  return key => {
    if (!cache.has(key)) cache.set(key, worker(key));
    return cache.get(key);
  };
}
