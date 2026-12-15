// Intentionally faulty: rounding the output cannot recover input precision.
export function sumMoney(entries) {
  const totals = {};
  for (const { currency, amount } of entries) {
    totals[currency] = (totals[currency] || 0) + Number(amount);
  }
  return Object.fromEntries(Object.entries(totals).map(([currency, value]) => [
    currency, value.toFixed(2)
  ]));
}
