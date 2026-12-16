# Engineering Review Casebook

[![Tests](https://github.com/lonnie33/engineering-review-casebook/actions/workflows/tests.yml/badge.svg)](https://github.com/lonnie33/engineering-review-casebook/actions/workflows/tests.yml)

Four executable code review cases that connect a requirement to a defect, a
correction, and regression evidence. The emphasis is on reasoning about behavior,
not collecting style preferences.

Each case includes an intentionally faulty implementation, a written review,
a corrected reference, and tests. The faulty files are examples for review;
the public entry point exports only the reference implementations.

## Run the cases

Requires Node.js 22 or later. No dependencies or package installation are needed.

```sh
git clone https://github.com/lonnie33/engineering-review-casebook.git
cd engineering-review-casebook
npm test
npm run demo
```

## Case index

| Case | Defect to investigate | Evidence and correction |
| --- | --- | --- |
| [Pagination](cases/pagination/REVIEW.md) | Valid falsy cursors truncate results; repeated cursors can loop indefinitely | Explicit sentinels, cycle detection, resource budgets, cancellation |
| [Money totals](cases/money/REVIEW.md) | Floating-point conversion loses precision before output formatting | Decimal-string parsing, integer minor units, currency-separated totals |
| [Concurrency](cases/concurrency/REVIEW.md) | Promise.all fan-out ignores the requested limit | Bounded workers, stable result order, caller cancellation, explicit failure policy |
| [Deduplication](cases/deduplication/REVIEW.md) | Caching settled promises prevents retries and returns stale results | Share only active work, evict on either outcome, preserve promise identity |

## Review workflow

1. Read the requirement at the start of a case's review document.
2. Inspect `flawed.js` and write down a concrete input that breaks the contract.
3. Compare your findings with `REVIEW.md`, including the stated boundaries.
4. Run the tests and inspect `reference.js` to see how the correction is checked.
5. Add a regression test when a new assumption or failure mode is discovered.

Use the [review guide](REVIEW_GUIDE.md) to separate evidence, impact, and the
smallest effective correction. Tests for pagination and money explicitly
demonstrate a failing result from the faulty implementation before checking the
reference behavior. The concurrency tests also demonstrate that the faulty
version exceeds the requested limit.

## Reference API

```js
import { collectPages, sumMoney, mapConcurrent } from "./src/index.js";

const totals = sumMoney([
  { currency: "USD", amount: "0.10" },
  { currency: "USD", amount: "0.20" }
]);
// { USD: "0.30" }
```

`collectPages(fetchPage, { maxPages, maxItems, signal })` accepts pages containing
`items` and an optional `nextCursor`.
`iteratePages(fetchPage, options)` yields one item array per page with the same
budgets and validation. Use `for await` and break early to avoid fetching or
retaining pages you do not need.
`mapConcurrent(items, concurrency, worker, { signal })` preserves input order and
waits for active workers to settle after a failure or cancellation. Workers receive
`(item, index, signal)` and can pass that signal to cancellable operations. The
first observed failure or cancellation reason is preserved.
Each review document describes the limits of its reference implementation.

`createSingleFlight(worker)` returns a function that shares active calls with the
same exact key. Settled calls are evicted so later requests perform fresh work.

These are focused examples with explicit contracts, not general-purpose finance,
pagination, or task-queue libraries. MIT licensed; see [LICENSE](LICENSE).
