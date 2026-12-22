import { getLocalMonth, isDateInPeriod, parseLocalDate } from "./dateUtils";

const sumAmounts = (entries) => entries.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);

/** Income, spending and what is left for one period ("All", "YYYY", "YYYY-Qn" or "YYYY-MM"). */
export function summarizeCashFlow(expenses = [], incomes = [], period = "All") {
  const income = sumAmounts(incomes.filter((e) => isDateInPeriod(e.date, period)));
  const spent = sumAmounts(expenses.filter((e) => isDateInPeriod(e.date, period)));
  const net = income - spent;
  // Share of income kept. Undefined without income, since any figure would be meaningless.
  const savingsRate = income > 0 ? (net / income) * 100 : null;
  return { income, spent, net, savingsRate };
}

function shiftMonth(month, delta) {
  const [year, monthNumber] = month.split("-").map(Number);
  const date = new Date(year, monthNumber - 1 + delta, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

/** The last calendar month a period covers, never later than the current month. */
export function lastMonthOfPeriod(period, today = getLocalMonth()) {
  if (!period || period === "All") return today;
  const [year, part] = period.split("-");
  let month;
  if (!part) month = `${year}-12`;
  else if (part.startsWith("Q")) month = `${year}-${String(Number(part.slice(1)) * 3).padStart(2, "0")}`;
  else month = period;
  return month > today ? today : month;
}

/** Income and spending per month for the `count` months ending with `endMonth`, oldest first. */
export function monthlyCashFlow(expenses = [], incomes = [], endMonth = getLocalMonth(), count = 6) {
  const months = Array.from({ length: count }, (_, i) => shiftMonth(endMonth, i - (count - 1)));
  return months.map((month) => {
    const { income, spent, net } = summarizeCashFlow(expenses, incomes, month);
    const label = parseLocalDate(`${month}-01`).toLocaleDateString(undefined, { month: "short" });
    return { month, label, income, spent, net };
  });
}
