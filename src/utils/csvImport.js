import { INCOME_TYPE } from "./transactionTypes";

export const MAX_IMPORT_ROWS = 5000;
const MAX_AMOUNT = 1000000000000;
const MAX_NAME_LENGTH = 200;
const MAX_CATEGORY_LENGTH = 32;

/** Splits CSV text into rows of cells. Handles quotes, "" escapes, line breaks inside quotes and ; or tab files. */
export function parseCsv(text) {
  const source = String(text ?? "").replace(/^\uFEFF/, "");
  const firstLine = source.split(/\r?\n/, 1)[0] || "";
  const count = (ch) => firstLine.split(ch).length - 1;
  const delimiter = [",", ";", "\t"].reduce((best, ch) => (count(ch) > count(best) ? ch : best), ",");

  const rows = [];
  let row = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    if (inQuotes) {
      if (ch === '"' && source[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && source[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }
  if (cell !== "" || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

const HEADER_ALIASES = {
  name: ["name", "description", "merchant", "title", "payee", "details", "narration", "particulars", "note", "notes", "item", "memo", "transaction", "remarks"],
  amount: ["amount", "value", "price", "total", "sum", "amt", "amount (inr)", "amount (usd)"],
  category: ["category", "tag", "group", "label"],
  date: ["date", "transaction date", "txn date", "value date", "posted", "posting date", "booking date", "created", "time"],
  type: ["type", "kind", "direction", "dr/cr", "cr/dr"],
  debit: ["debit", "withdrawal", "withdrawals", "withdrawal amount", "debit amount", "money out", "paid out", "spent"],
  credit: ["credit", "deposit", "deposits", "deposit amount", "credit amount", "money in", "paid in", "received"],
};

const normalizeHeader = (cell) => String(cell ?? "").trim().toLowerCase().replace(/\s+/g, " ");

/** Finds which column holds what. Returns null when the row is not a usable header. */
export function detectColumns(headerRow) {
  const cells = headerRow.map(normalizeHeader);
  const columns = {};
  const taken = new Set();
  // Exact names first, so "Transaction Date" is never mistaken for a "Transaction" name column.
  const assign = (matches) =>
    Object.entries(HEADER_ALIASES).forEach(([field, aliases]) => {
      if (columns[field] !== undefined) return;
      const index = cells.findIndex((c, i) => !taken.has(i) && matches(c, aliases));
      if (index >= 0) {
        columns[field] = index;
        taken.add(index);
      }
    });
  assign((c, aliases) => aliases.includes(c));
  assign((c, aliases) => aliases.some((a) => c.startsWith(a)));
  const hasAmount = columns.amount !== undefined || columns.debit !== undefined || columns.credit !== undefined;
  return columns.name !== undefined && columns.date !== undefined && hasAmount ? columns : null;
}

/** Reads "1,234.50", "₹ 450", "(20.00)" or "-15" as a number. Returns NaN when it is not one. */
export function parseAmount(raw) {
  let text = String(raw ?? "").trim();
  if (!text) return NaN;
  let negative = false;
  if (/^\(.*\)$/.test(text)) {
    negative = true;
    text = text.slice(1, -1);
  }
  text = text.replace(/[^\d.,-]/g, "");
  if (text.startsWith("-")) {
    negative = true;
    text = text.slice(1);
  }
  // "1.234,50" (European) has the comma last; otherwise commas group thousands.
  if (/,\d{1,2}$/.test(text) && text.includes(".")) text = text.replace(/\./g, "").replace(",", ".");
  // 1,234.50 (thousands) or 1,23,456.50 (Indian lakhs).
  else if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(text) || /^\d{1,2}(,\d{2})+,\d{3}(\.\d+)?$/.test(text)) text = text.replace(/,/g, "");
  else if (/^\d+,\d{1,2}$/.test(text)) text = text.replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(text)) return NaN;
  const value = Number(text);
  return negative ? -value : value;
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

function toIsoDate(year, month, day) {
  const y = year < 100 ? 2000 + year : year;
  const date = new Date(y, month - 1, day);
  if (date.getFullYear() !== y || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
  if (y < 1970 || y > 2100) return null;
  return `${y}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** The two leading numbers of a numeric date like 03/04/2026, used to tell day-first from month-first. */
function numericDateParts(raw) {
  const match = String(raw ?? "").trim().replace(/^'/, "").match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/);
  return match ? [Number(match[1]), Number(match[2])] : null;
}

/** Reads a date in the common spreadsheet and bank formats as YYYY-MM-DD, or null. */
export function parseDate(raw, order = "dmy") {
  const text = String(raw ?? "").trim().replace(/^'/, "");
  if (!text) return null;

  let match = text.match(/^(\d{4})[/.-](\d{1,2})[/.-](\d{1,2})/);
  if (match) return toIsoDate(Number(match[1]), Number(match[2]), Number(match[3]));

  match = text.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/);
  if (match) {
    const [a, b, year] = [Number(match[1]), Number(match[2]), Number(match[3])];
    return order === "mdy" ? toIsoDate(year, a, b) : toIsoDate(year, b, a);
  }

  // 12 Jan 2026, 12-Jan-26
  match = text.match(/^(\d{1,2})[\s-]([a-z]{3})[a-z]*[\s,-]+(\d{2,4})/i);
  if (match) {
    const month = MONTHS.indexOf(match[2].toLowerCase()) + 1;
    return month ? toIsoDate(Number(match[3]), month, Number(match[1])) : null;
  }

  // Jan 12, 2026
  match = text.match(/^([a-z]{3})[a-z]*\s+(\d{1,2}),?\s+(\d{2,4})/i);
  if (match) {
    const month = MONTHS.indexOf(match[1].toLowerCase()) + 1;
    return month ? toIsoDate(Number(match[3]), month, Number(match[2])) : null;
  }
  return null;
}

// Heading, subtotal and total lines that ExoVault's own export adds around the entries.
const SUMMARY_ROW = /^(---|month (subtotal|spent|income)|final grand total|total spent|total income|net \()/i;

const INCOME_WORDS = ["income", "credit", "cr", "deposit", "received", "in"];

const duplicateKey = (entry) =>
  [String(entry.name).trim().toLowerCase(), Number(entry.amount).toFixed(2), entry.date, entry.type === INCOME_TYPE ? "i" : "e"].join("|");

/**
 * Turns parsed CSV rows into entries ready to save, and explains every row it leaves out.
 * `dateOrder` is "dmy", "mdy" or "auto" (decided from the file; day-first when it cannot tell).
 */
export function prepareImport(rows, { categories = [], incomeCategories = [], existing = [], dateOrder = "auto" } = {}) {
  const result = {
    entries: [],
    problems: [],
    duplicates: 0,
    newCategories: [],
    dateOrder: "dmy",
    isDateOrderAmbiguous: false,
    tooManyRows: false,
    error: "",
  };

  const headerIndex = rows.slice(0, 10).findIndex((row) => detectColumns(row));
  if (headerIndex < 0) {
    result.error =
      "We could not find the columns. The first row should name them, with at least a name (or description), an amount and a date.";
    return result;
  }
  const columns = detectColumns(rows[headerIndex]);
  const cellOf = (row, field) => (columns[field] === undefined ? "" : String(row[columns[field]] ?? "").trim());

  const dataRows = rows
    .slice(headerIndex + 1)
    .map((row, i) => ({ row, line: headerIndex + 2 + i }))
    .filter(({ row }) => row.some((cell) => String(cell).trim() !== ""))
    .filter(({ row }) => !SUMMARY_ROW.test(cellOf(row, "name")));

  if (dataRows.length > MAX_IMPORT_ROWS) {
    result.tooManyRows = true;
    result.error = `This file has ${dataRows.length.toLocaleString()} rows. Import at most ${MAX_IMPORT_ROWS.toLocaleString()} at a time by splitting the file.`;
    return result;
  }

  // Day-first or month-first: any number above 12 settles it.
  let order = dateOrder;
  if (order === "auto") {
    const parts = dataRows.map(({ row }) => numericDateParts(cellOf(row, "date"))).filter(Boolean);
    if (parts.some(([a]) => a > 12)) order = "dmy";
    else if (parts.some(([, b]) => b > 12)) order = "mdy";
    else {
      order = "dmy";
      result.isDateOrderAmbiguous = parts.length > 0;
    }
  }
  result.dateOrder = order;

  const existingKeys = new Set(existing.map(duplicateKey));
  const categoryByLower = new Map(categories.map((c) => [c.toLowerCase(), c]));
  const incomeByLower = new Map(incomeCategories.map((c) => [c.toLowerCase(), c]));
  const newCategories = new Map();
  const fallbackIncomeCategory = incomeCategories.includes("Other income") ? "Other income" : incomeCategories[0];

  dataRows.forEach(({ row, line }) => {
    const name = cellOf(row, "name").replace(/\s+/g, " ").slice(0, MAX_NAME_LENGTH);
    if (!name) {
      result.problems.push({ line, reason: "No name or description" });
      return;
    }

    let amount;
    let isIncomeRow;
    if (columns.amount !== undefined) {
      amount = parseAmount(cellOf(row, "amount"));
      const typeText = cellOf(row, "type").toLowerCase();
      isIncomeRow = typeText ? INCOME_WORDS.includes(typeText) : false;
    } else {
      const debit = parseAmount(cellOf(row, "debit"));
      const credit = parseAmount(cellOf(row, "credit"));
      if (Math.abs(credit) > 0) {
        amount = credit;
        isIncomeRow = true;
      } else {
        amount = debit;
        isIncomeRow = false;
      }
    }
    if (!Number.isFinite(amount) || amount === 0) {
      result.problems.push({ line, reason: "Amount is missing or not a number" });
      return;
    }
    amount = Math.round(Math.abs(amount) * 100) / 100;
    if (amount > MAX_AMOUNT) {
      result.problems.push({ line, reason: "Amount is too large" });
      return;
    }

    const date = parseDate(cellOf(row, "date"), order);
    if (!date) {
      result.problems.push({ line, reason: "Date could not be read" });
      return;
    }

    const rawCategory = cellOf(row, "category").slice(0, MAX_CATEGORY_LENGTH);
    let category;
    if (isIncomeRow) {
      category = incomeByLower.get(rawCategory.toLowerCase()) || fallbackIncomeCategory;
    } else if (!rawCategory) {
      category = categoryByLower.get("other") || "Other";
    } else {
      category = categoryByLower.get(rawCategory.toLowerCase()) || newCategories.get(rawCategory.toLowerCase());
      if (!category) {
        category = rawCategory;
        newCategories.set(rawCategory.toLowerCase(), rawCategory);
      }
    }

    const entry = { name, amount, category, date, isRecurring: false, ...(isIncomeRow ? { type: INCOME_TYPE } : {}) };
    if (existingKeys.has(duplicateKey(entry))) {
      result.duplicates += 1;
      return;
    }
    result.entries.push(entry);
  });

  // Only categories still used by an entry that will be saved.
  const used = new Set(result.entries.map((e) => e.category));
  result.newCategories = [...newCategories.values()].filter((c) => used.has(c));
  return result;
}
