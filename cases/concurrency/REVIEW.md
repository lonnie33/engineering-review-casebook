# Bounded work: a parameter is not a concurrency policy

## Requirement

Apply an asynchronous worker to every item, preserving input order in the result.
Run no more than `concurrency` workers at once. Stop scheduling new items after
the first observed failure or caller cancellation, let active workers settle,
then reject with that reason. Pass an optional caller signal to workers for
cooperative cancellation. Validate the limit and worker before doing any work.

## Findings in the faulty implementation

1. **Resource control:** `Promise.all(items.map(worker))` starts every operation
   immediately; it ignores the requested limit.
2. **Failure behavior:** a rejected aggregate promise does not stop operations
   that have already started. This matters when work has side effects.
3. **Validation:** invalid limits are silently accepted.
4. **Cancellation:** callers cannot stop queued work or pass cancellation through
   to an active worker.

## Correction and tradeoffs

Start a fixed number of worker loops sharing a next-item index. Save each result
at its input index so completion order does not change the output. A failure flag
prevents subsequent scheduling. All active workers settle before the function
rejects, avoiding background work that outlives the returned promise. An abort
listener stops further scheduling, and workers receive the caller's signal as
their third argument. The first observed worker error or cancellation wins.

The mapper cannot force active work to stop or roll it back. Workers must honor
the signal to cancel promptly. A worker that ignores cancellation or never settles
can delay rejection. This is a bounded batch map, not a streaming queue.

Run the regression tests:

```sh
node --test test/concurrency.test.js
node --test test/cancellation.test.js
```
