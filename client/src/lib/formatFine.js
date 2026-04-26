/** @param {string} [symbol] @param {number} amount */
export function formatCurrency(symbol = "$", amount) {
  const n = Number(amount);
  if (Number.isNaN(n)) return `${symbol}0.00`;
  return `${symbol}${n.toFixed(2)}`;
}

/**
 * @param {object} p
 * @param {string} [p.symbol]
 * @param {number} p.days
 * @param {number} p.ratePerDay
 * @param {number} p.total
 */
export function fineBreakdownText({ symbol = "$", days, ratePerDay, total }) {
  const d = Math.max(0, Math.floor(Number(days) || 0));
  const r = Number(ratePerDay) || 0;
  const t = Number(total) || 0;
  return `${d} day${d === 1 ? "" : "s"} overdue × ${formatCurrency(symbol, r)}/day = ${formatCurrency(symbol, t)}`;
}
