// Intentionally faulty: an unused limit does not bound Promise.all fan-out.
export async function mapConcurrent(items, concurrency, worker) {
  return Promise.all(items.map(worker));
}
