import { collectPages, sumMoney, mapConcurrent } from "../src/index.js";

const pages = new Map([
  [undefined, { items: [1], nextCursor: 0 }],
  [0, { items: [2, 3], nextCursor: null }]
]);
console.log(JSON.stringify({
  pagination: await collectPages(async ({ cursor }) => pages.get(cursor)),
  money: sumMoney([
    { currency: "USD", amount: "0.10" },
    { currency: "USD", amount: "0.20" },
    { currency: "EUR", amount: "12.30" }
  ]),
  concurrency: await mapConcurrent([1, 2, 3], 2, async value => value * 2)
}, null, 2));
