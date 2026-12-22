import process from "node:process";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildAiRequest, InvalidRequest } from "../../functions/aiRequest.js";
import { getLocalDate, isDateInPeriod, parseLocalDate } from "./dateUtils";
import { parseExpenseOffline, sanitizeParsedExpense, summarizeLedger } from "./expenseParsing";
import { csvText } from "./exportCSV";
import { getDueRecurringExpenses } from "./recurring";

const CATEGORIES = ["Food", "Bills", "Other"];

describe("local dates", () => {
  const originalTz = process.env.TZ;
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    process.env.TZ = originalTz ?? "";
    if (originalTz === undefined) delete process.env.TZ;
  });

  it("uses the Indian calendar day just after midnight IST", () => {
    process.env.TZ = "Asia/Kolkata";
    vi.setSystemTime(new Date("2026-02-28T20:00:00Z")); // 01:30 on 1 March in India
    expect(new Date().toISOString().slice(0, 10)).toBe("2026-02-28");
    expect(getLocalDate()).toBe("2026-03-01");
  });

  it("keeps 1 January in its own year west of UTC", () => {
    process.env.TZ = "America/New_York";
    expect(new Date("2026-01-01").getFullYear()).toBe(2025);
    expect(parseLocalDate("2026-01-01").getFullYear()).toBe(2026);
    expect(isDateInPeriod("2026-01-01", "2026")).toBe(true);
    expect(isDateInPeriod("2026-01-01", "2026-Q1")).toBe(true);
  });
});

describe("getDueRecurringExpenses", () => {
  const rent = (date, amount = 100, extra = {}) => ({
    name: "Rent", category: "Bills", amount, date, isRecurring: true, ...extra,
  });
  const due = (expenses, month) => getDueRecurringExpenses(expenses, "u1", month).map((d) => d.data);

  it("clamps the 31st to the end of a short month, then returns to the 31st", () => {
    const [feb] = due([rent("2026-01-31")], "2026-02");
    expect(feb.date).toBe("2026-02-28");
    const [mar] = due([rent("2026-01-31"), feb], "2026-03");
    expect(mar.date).toBe("2026-03-31");
  });

  it("respects a day the user moved after it was generated", () => {
    const [mar] = due([rent("2026-02-10", 100, { recurringDay: 31 })], "2026-03");
    expect(mar.date).toBe("2026-03-10");
  });

  it("continues only the new amount after an edit", () => {
    const result = due([rent("2026-01-05", 100), rent("2026-02-05", 120)], "2026-03");
    expect(result.map((e) => e.amount)).toEqual([120]);
  });

  it("does not add another copy when this month's amount was edited", () => {
    expect(due([rent("2026-01-05", 100), rent("2026-02-05", 120)], "2026-02")).toEqual([]);
  });

  it("continues two separate entries that share a name", () => {
    expect(due([rent("2026-01-05", 100), rent("2026-01-20", 300)], "2026-02")).toHaveLength(2);
  });

  it("ignores one-off, future and already logged expenses", () => {
    expect(due([rent("2026-01-05", 100, { isRecurring: false })], "2026-02")).toEqual([]);
    expect(due([rent("2026-05-05")], "2026-02")).toEqual([]);
    expect(due([rent("2026-01-05"), rent("2026-02-09", 100, { isRecurring: false })], "2026-02")).toEqual([]);
  });

  it("fills in months that were skipped, oldest first", () => {
    const result = due([rent("2026-01-05")], "2026-04");
    expect(result.map((e) => e.date)).toEqual(["2026-02-05", "2026-03-05", "2026-04-05"]);
  });

  it("fills in at most 12 missed months", () => {
    const result = due([rent("2024-01-05")], "2026-04");
    expect(result).toHaveLength(12);
    expect(result[0].date).toBe("2025-05-05");
  });

  it("does not fill in months before a back-dated entry was saved", () => {
    const saved = new Date(2026, 3, 2).getTime(); // 2 Apr 2026
    const result = due([rent("2026-01-05", 100, { createdAt: saved })], "2026-05");
    expect(result.map((e) => e.date)).toEqual(["2026-04-05", "2026-05-05"]);
  });

  it("stops a series once its latest entry was stopped", () => {
    const stopped = rent("2026-02-05", 100, { isRecurring: false, recurringStopped: true });
    expect(due([rent("2026-01-05"), stopped], "2026-04")).toEqual([]);
  });

  it("stops only the entry that was stopped when two share a name", () => {
    const stopped = rent("2026-01-20", 300, { isRecurring: false, recurringStopped: true });
    const result = due([rent("2026-01-05", 100), stopped], "2026-02");
    expect(result.map((e) => e.amount)).toEqual([100]);
  });

  it("gives the same ID in every tab, and a new one each month", () => {
    const id = (month) => getDueRecurringExpenses([rent("2026-01-05")], "u1", month).at(-1).id;
    expect(id("2026-02")).toBe(id("2026-02"));
    expect(id("2026-02")).not.toBe(id("2026-03"));
  });
});

describe("expense parsing", () => {
  it("keeps the letter i in names", () => {
    expect(parseExpenseOffline("I spent ₹1,250.50 pizza")).toMatchObject({
      name: "Pizza", amount: "1,250.50", category: "Food",
    });
    expect(parseExpenseOffline("Spent 90 on Chai today").name).toBe("Chai");
  });

  it("accepts numeric strings and known categories", () => {
    expect(
      sanitizeParsedExpense({ name: " Cafe ", amount: "1,250.50", category: "food", date: "2026-02-03" }, CATEGORIES)
    ).toEqual({ name: "Cafe", amount: 1250.5, category: "Food", date: "2026-02-03" });
  });

  it.each([-5, 0, "abc", "", null, undefined, Infinity, {}])("rejects the amount %s", (amount) => {
    expect(sanitizeParsedExpense({ amount }, CATEGORIES).amount).toBeNull();
  });

  it("replaces unknown categories and impossible dates", () => {
    expect(sanitizeParsedExpense({ category: "Hacks", date: "2026-02-31" }, CATEGORIES)).toMatchObject({
      category: "Other", date: getLocalDate(),
    });
    expect(sanitizeParsedExpense([], CATEGORIES)).toBeNull();
  });

  it("caps what is sent to the AI and fits the server limit", () => {
    const expenses = Array.from({ length: 2000 }, (_, i) => ({
      id: `doc${i}`, userId: "secret-uid", name: "x".repeat(200), amount: 1, category: `Category ${i % 10}`,
      date: `20${10 + (i % 15)}-0${1 + (i % 9)}-10`,
    }));
    const summary = summarizeLedger(expenses);
    const json = JSON.stringify(summary);
    expect(summary.lifetimeTotal).toBe(2000);
    expect(summary.recentTransactions).toHaveLength(50);
    expect(Object.keys(summary.categoryTotalsByMonth)).toHaveLength(12);
    expect(json).not.toContain("secret-uid");
    expect(() => buildAiRequest({ action: "chat", message: "hi", ledgerSummary: json })).not.toThrow();
  });
});

describe("csvText", () => {
  it("escapes quotes and neutralizes formulas", () => {
    expect(csvText('A "big", one')).toBe('"A ""big"", one"');
    expect(csvText("=1+1")).toBe('"\'=1+1"');
    expect(csvText(" @SUM(A1)")).toBe('"\' @SUM(A1)"');
    expect(csvText(undefined)).toBe('""');
  });
});

describe("buildAiRequest", () => {
  const receipt = { action: "parseReceipt", today: "2026-02-03", image: "abc", mimeType: "image/png" };

  it("builds a receipt request", () => {
    const request = buildAiRequest({ ...receipt, categories: CATEGORIES });
    expect(request.json).toBe(true);
    expect(request.parts[1]).toEqual({ inlineData: { data: "abc", mimeType: "image/png" } });
  });

  it.each([
    undefined,
    { action: "other" },
    { action: "chat", message: "x".repeat(1001), ledgerSummary: "{}" },
    { action: "chat", message: { a: 1 }, ledgerSummary: "{}" },
    { action: "parseExpense", text: "hi", today: "tomorrow!!" },
    { ...receipt, mimeType: "text/html" },
    { ...receipt, image: "x".repeat(7_000_001) },
  ])("rejects bad request %#", (data) => {
    expect(() => buildAiRequest(data)).toThrow(InvalidRequest);
  });
});
