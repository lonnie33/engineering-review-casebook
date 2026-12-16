# Deduplication: sharing active work is not result caching

## Requirement

Concurrent calls with the same exact key share one worker invocation and the
same promise. Different keys can proceed independently. Success and failure
both evict the entry so a later call performs fresh work. Synchronous worker
throws are delivered as rejected promises, consistently with async failures.

## Findings in the faulty implementation

1. A transient rejection stays cached forever, so retries never reach the worker.
2. Successful values also stay cached, turning concurrency control into an
   undocumented stale-data cache with unbounded settled-key retention.
3. A synchronous throw escapes before a promise is returned.

## Correction and tradeoffs

The reference registers a shared promise before invoking the worker in a
microtask, then evicts that promise in `finally` for either outcome. The returned
promise includes cleanup, so callers observing settlement can immediately start
fresh work. Tests demonstrate failed retry behavior in the faulty version and
check invocation counts, promise identity, independent keys, and sync throws.

Keys use Map identity: the number `1` and string `"1"` are distinct, and object
keys share only when they are the same object. There is no serialization, TTL,
result cache, or cross-process coordination. Reentrant workers must not await
their own key: that creates a dependency cycle. Cancellation is not exposed;
one consumer must not cancel work still shared by others. Workers that never
settle retain their key until they finish, so callers should bound their work.

```js
const run = createSingleFlight(key => fetchRecord(key));
const first = run("record-1");
const second = run("record-1");
// first === second; only one fetchRecord call is active.
```

Run `node --test test/deduplication.test.js`.
