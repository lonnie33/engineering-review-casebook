# Bounded work: a parameter is not a concurrency policy

## Requirement

Apply an asynchronous worker to every item, preserving input order in the result.
Run no more than `concurrency` workers at once. Stop scheduling new items after
the first observed failure, let active workers settle, then reject with that
failure. Validate the limit and worker before doing any work.

## Findings in the faulty implementation

1. **Resource control:** `Promise.all(items.map(worker))` starts every operation
   immediately; it ignores the requested limit.
2. **Failure behavior:** a rejected aggregate promise does not stop operations
   that have already started. This matters when work has side effects.
3. **Validation:** invalid limits are silently accepted.

## Correction and tradeoffs

Start a fixed number of worker loops sharing a next-item index. Save each result
at its input index so completion order does not change the output. A failure flag
prevents subsequent scheduling. All active workers settle before the function
rejects, avoiding background work that outlives the returned promise.

Already-started work is not cancelled or rolled back. This policy can delay
rejection if another worker is slow or never settles. Prompt cancellation would
require a cooperative worker API and a separate abort policy. This is a bounded
batch map, not a streaming queue.

Run the regression tests:

```sh
node --test test/concurrency.test.js
```
