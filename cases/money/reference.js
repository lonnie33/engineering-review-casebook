function parseCents(amount) {
  if (typeof amount !== "string") throw new TypeError("Amounts must be decimal strings");
  const match = /^(-?)(\d+)(?:\.(\d{1,2}))?$/.exec(amount);
  if (!match) throw new TypeError("Amounts require a whole part and at most two decimal places");
  const [, sign, whole, fraction = ""] = match;
  const magnitude = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"));
  return sign ? -magnitude : magnitude;
}

function formatCents(cents) {
  const sign = cents < 0n ? "-" : "";
  const magnitude = cents < 0n ? -cents : cents;
  return `${sign}${magnitude / 100n}.${String(magnitude % 100n).padStart(2, "0")}`;
}

export function sumMoney(entries) {
  if (!Array.isArray(entries)) throw new TypeError("entries must be an array");
  const totals = new Map();
  for (const entry of entries) {
    if (!entry || typeof entry.currency !== "string" || !/^[A-Z]{3}$/.test(entry.currency)) {
      throw new TypeError("Currency labels must contain three uppercase letters");
    }
    const cents = parseCents(entry.amount);
    totals.set(entry.currency, (totals.get(entry.currency) || 0n) + cents);
  }
  return Object.fromEntries([...totals].map(([currency, cents]) => [currency, formatCents(cents)]));
}
