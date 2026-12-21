import { getLocalDate, parseLocalDate } from "./dateUtils";

function isRealDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  return getLocalDate(parseLocalDate(value)) === value;
}

/**
 * Makes untrusted AI output safe to use. `amount` is null when it is missing or not a
 * positive number, so callers must not save without one.
 */
export function sanitizeParsedExpense(raw, categories = []) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;

  const amount = typeof raw.amount === "string" ? Number(raw.amount.replace(/,/g, "")) : raw.amount;
  const category = categories.find(
    (c) => typeof raw.category === "string" && c.toLowerCase() === raw.category.trim().toLowerCase()
  );

  return {
    name: (typeof raw.name === "string" && raw.name.trim().slice(0, 200)) || "Miscellaneous",
    amount: Number.isFinite(amount) && amount > 0 ? amount : null,
    category: category || "Other",
    date: isRealDate(raw.date) ? raw.date : getLocalDate(),
  };
}

const KEYWORDS = {
  Food: ["food", "pizza", "burger", "drink", "coffee", "chai", "lunch", "dinner", "restaurant", "swiggy", "zomato", "biryani", "coke"],
  Transport: ["uber", "ola", "auto", "bus", "train", "metro", "petrol", "fuel", "gas", "ride", "taxi"],
  Shopping: ["amazon", "flipkart", "clothes", "shoes", "shirt", "mall", "shopping", "gift"],
  Entertainment: ["movie", "netflix", "game", "gaming", "hotstar", "club", "party"],
  Bills: ["recharge", "electricity", "bill", "rent", "wifi", "internet", "subscription"],
};

/** Offline keyword parser used when the AI backend is not enabled. */
export function parseExpenseOffline(text) {
  const lowerText = text.toLowerCase();
  const amount = text.match(/\d[\d,]*(\.\d+)?/)?.[0];
  const category = Object.keys(KEYWORDS).find((cat) =>
    KEYWORDS[cat].some((word) => lowerText.includes(word))
  );

  let name;
  if (lowerText.includes(" on ")) {
    name = text.split(/ on /i)[1];
  } else if (lowerText.includes(" for ")) {
    name = text.split(/ for /i)[1];
  } else {
    name = text
      .replace(/\d[\d,.]*/g, " ")
      .replace(/\b(spent|i|buy|bought|rupees|inr|rs|dollars|euro)\b|[$₹€£¥]/gi, " ");
  }
  name = name.replace(/\b(yesterday|today)\b/gi, " ").replace(/\s+/g, " ").trim();

  const date = new Date();
  if (lowerText.includes("yesterday")) date.setDate(date.getDate() - 1);

  return {
    name: name.charAt(0).toUpperCase() + name.slice(1),
    amount,
    category,
    date: getLocalDate(date),
  };
}

/** Totals plus recent entries, so the full ledger never leaves the app. */
export function summarizeLedger(expenses, { months = 12, recent = 50 } = {}) {
  const totalsByMonth = {};
  let lifetimeTotal = 0;

  expenses.forEach((e) => {
    const amount = Number(e.amount) || 0;
    const month = e.date?.slice(0, 7) || "undated";
    const category = e.category || "Other";
    lifetimeTotal += amount;
    totalsByMonth[month] ??= {};
    totalsByMonth[month][category] = (totalsByMonth[month][category] || 0) + amount;
  });

  return {
    today: getLocalDate(),
    transactionCount: expenses.length,
    lifetimeTotal,
    categoryTotalsByMonth: Object.fromEntries(
      Object.entries(totalsByMonth)
        .sort(([a], [b]) => b.localeCompare(a))
        .slice(0, months)
    ),
    recentTransactions: [...expenses]
      .sort((a, b) => (b.date || "").localeCompare(a.date || ""))
      .slice(0, recent)
      .map(({ name, amount, category, date }) => ({ name: name?.slice(0, 100), amount, category, date })),
  };
}
