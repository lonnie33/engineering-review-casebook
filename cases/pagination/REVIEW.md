# Pagination: truthiness is not a termination contract

## Requirement

Collect items in server order. A null or omitted `nextCursor` ends the sequence;
zero and the empty string are valid opaque cursors. Reject malformed pages,
repeated cursors, and excessive page or item counts. Propagate cancellation.

## Findings in the faulty implementation

1. **Correctness:** `while (cursor)` discards valid zero and empty-string cursors,
   silently returning incomplete results.
2. **Resource control:** repeated cursors can create an infinite request loop.
   Even unique cursors can continue indefinitely without a page budget.
3. **Input contract:** `page.items` is trusted without checking its shape or size.
4. **Cancellation:** callers cannot stop a sequence through an abort signal.

## Correction and tradeoffs

The reference checks the termination sentinel explicitly and tracks visited
cursors. Independent page and item budgets bound the number of requests and the
stored result count. It checks cancellation before and after each request and
passes the signal to the page provider.

The provider must honor the signal to stop an in-flight request promptly. Item
limits apply after a page is decoded; they are not a network response-size limit.
Cursor comparison uses exact JavaScript values, so `0` and `"0"` are distinct.
Items are not deduplicated because no identity rule was specified.

`iteratePages` exposes the same validation as an async generator of item arrays.
It fetches only when the consumer requests another batch, so breaking a
`for await` loop prevents later requests and avoids collecting all items in
memory. Each yielded array is a shallow copy; item objects retain their identity.
`collectPages` collects these batches for callers that need one result array.
Budgets count every fetched item, including batches the consumer has processed.
Already yielded batches cannot be rolled back if a later page fails. Validation
starts on the first iterator request, as with other async generators.

Run the regression tests:

```sh
node --test test/pagination.test.js
```
