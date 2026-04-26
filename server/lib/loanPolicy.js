import "../loadEnv.js";

const MS_DAY = 86400000;

/** Standard loan length (days) once a borrow is approved. */
export const LOAN_PERIOD_DAYS = Math.max(
  1,
  parseInt(String(process.env.LOAN_PERIOD_DAYS || "14"), 10) || 14
);

/** Charged for each full or partial calendar day after the due time (default $1.00 / day). */
export const OVERDUE_FINE_PER_DAY = Math.max(
  0,
  Number.parseFloat(String(process.env.OVERDUE_FINE_PER_DAY ?? "1")) || 0
);

export const FINE_CURRENCY_SYMBOL = (process.env.FINE_CURRENCY_SYMBOL || "$").trim() || "$";

export function loanPolicyResponse() {
  return {
    loanPeriodDays: LOAN_PERIOD_DAYS,
    overdueFinePerDay: OVERDUE_FINE_PER_DAY,
    currencySymbol: FINE_CURRENCY_SYMBOL,
    /** Human-readable, e.g. $1.00 (for UI labels) */
    fineRateLabel: `${FINE_CURRENCY_SYMBOL}${OVERDUE_FINE_PER_DAY.toFixed(2)}/day`,
  };
}

/**
 * @param {Date | string | undefined} dueDate
 * @returns {{ overdueDays: number, overdueFine: number, isOverdue: boolean }}
 */
export function computeOverdueFine(dueDate) {
  if (!dueDate) {
    return { overdueDays: 0, overdueFine: 0, isOverdue: false };
  }
  const end = new Date(dueDate).getTime();
  const now = Date.now();
  if (now <= end) {
    return { overdueDays: 0, overdueFine: 0, isOverdue: false };
  }
  const overdueDays = Math.max(0, Math.ceil((now - end) / MS_DAY));
  const overdueFine = Math.round(overdueDays * OVERDUE_FINE_PER_DAY * 100) / 100;
  return { overdueDays, overdueFine, isOverdue: true };
}
