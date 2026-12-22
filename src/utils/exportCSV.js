import { isDateInPeriod, parseLocalDate } from "./dateUtils";
import { isIncome } from "./transactionTypes";

/** Quotes user text and stops spreadsheets from running it as a formula. */
export function csvText(value) {
  const text = String(value ?? "");
  const safe = /^\s*[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

const BLANK = ["", "", "", "", "", ""];

/**
 * Builds the CSV rows (header first) for the entries in a period, oldest first, grouped by month.
 * Spending and income are totalled apart, since adding them together means nothing.
 */
export function buildCsvRows(entries, monthFilter) {
  if (!entries || entries.length === 0) return [];

  // "All" means the whole ledger, the same as passing no period.
  const isFullHistory = !monthFilter || monthFilter === "All";
  const filtered = !isFullHistory ? entries.filter((exp) => isDateInPeriod(exp.date, monthFilter)) : entries;
  if (filtered.length === 0) return [];

  const sorted = [...filtered].sort((a, b) => parseLocalDate(a.date) - parseLocalDate(b.date));
  const hasIncome = sorted.some(isIncome);

  const rows = [["Name", "Amount", "Category", "Date", "Type", "Recurring"]];
  const totals = { spent: 0, income: 0 };
  let monthTotals = { spent: 0, income: 0 };
  let currentMonth = "";

  const pushMonthSubtotal = () => {
    rows.push(BLANK);
    if (hasIncome) {
      rows.push([`"Month spent (${currentMonth})"`, monthTotals.spent.toFixed(2), "", "", "", ""]);
      rows.push([`"Month income (${currentMonth})"`, monthTotals.income.toFixed(2), "", "", "", ""]);
    } else {
      rows.push([`"Month Subtotal (${currentMonth})"`, monthTotals.spent.toFixed(2), "", "", "", ""]);
    }
  };

  sorted.forEach((exp) => {
    const expMonth = exp.date?.slice(0, 7) || "Misc";
    const amt = Number(exp.amount) || 0;
    const income = isIncome(exp);

    if (expMonth !== currentMonth) {
      if (currentMonth !== "" && isFullHistory) {
        pushMonthSubtotal();
        rows.push(BLANK);
        monthTotals = { spent: 0, income: 0 };
      }
      const heading = hasIncome ? "TRANSACTIONS FOR" : "SPENDING FOR";
      rows.push([`"--- ${heading} ${expMonth.toUpperCase()} ---"`, "", "", "", "", ""]);
      currentMonth = expMonth;
    }

    rows.push([
      csvText(exp.name),
      amt,
      csvText(exp.category),
      csvText(`'${exp.date || ""}`), // The quote keeps Excel from turning the date into ###
      income ? "Income" : "Expense",
      exp.isRecurring ? "Yes" : "No",
    ]);

    const key = income ? "income" : "spent";
    monthTotals[key] += amt;
    totals[key] += amt;
  });

  if (isFullHistory) pushMonthSubtotal();

  rows.push(BLANK, BLANK);
  if (hasIncome) {
    rows.push([`"TOTAL SPENT"`, totals.spent.toFixed(2), "", "", "", ""]);
    rows.push([`"TOTAL INCOME"`, totals.income.toFixed(2), "", "", "", ""]);
    rows.push([`"NET (INCOME - SPENT)"`, (totals.income - totals.spent).toFixed(2), "", "", "", ""]);
  } else {
    rows.push([`"FINAL GRAND TOTAL"`, totals.spent.toFixed(2), "", "", "", ""]);
  }
  return rows;
}

export function exportToCSV(entries, monthFilter) {
  const rows = buildCsvRows(entries, monthFilter);
  if (rows.length === 0) return;
  const isFullHistory = !monthFilter || monthFilter === "All";

  // BOM (Byte Order Mark) for Excel to open UTF-8 correctly
  const csvContent = "\ufeff" + rows.map((r) => r.join(",")).join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);
  link.setAttribute("href", url);
  link.setAttribute("download", `expenses_${isFullHistory ? "full_ledger" : monthFilter}.csv`);
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
