# Money totals: display rounding cannot restore lost precision

## Requirement

Accept an array of `{ currency, amount }` records. Amounts are decimal strings
with a whole part and at most two fractional digits, optionally negative. Return
exact, two-decimal string totals grouped by currency. Never convert currencies
or silently round input amounts.

## Findings in the faulty implementation

1. **Correctness:** `Number(amount)` can lose precision before accumulation,
   especially when the whole amount approaches JavaScript's safe integer limit.
2. **Validation:** invalid inputs become `NaN`, and extra decimal places are
   silently rounded rather than rejected.
3. **Contract clarity:** formatting to two decimal places only changes the final
   representation; it does not make earlier arithmetic exact.

For example, `9007199254740991.01` plus `0.01` must produce
`9007199254740991.02`, without losing the fractional part.

## Correction and tradeoffs

Parse decimal strings into integer minor units with `BigInt`, group totals by
currency, and format only after addition. This avoids binary floating-point
arithmetic and preserves amounts beyond Number's safe range.

The case explicitly assumes two-decimal units. It is not a general currency
library: actual currency-specific scales, exchange rates, locale parsing, and
rounding rules require separate requirements. Three-letter currency labels are
validated syntactically, not checked against an ISO currency registry.

Run the regression tests:

```sh
node --test test/money.test.js
```
