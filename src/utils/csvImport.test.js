import { describe, expect, it } from "vitest";
import { parseCsv, parseAmount, parseDate, detectColumns, prepareImport } from "./csvImport";
import { buildCsvRows } from "./exportCSV";
import { summarizeCashFlow, lastMonthOfPeriod, monthlyCashFlow } from "./cashFlow";

const CATEGORIES = ["Food", "Transport", "Bills", "Other"];
const INCOME_CATEGORIES = ["Salary", "Freelance", "Other income"];
const prepare = (csv, options = {}) =>
  prepareImport(parseCsv(csv), { categories: CATEGORIES, incomeCategories: INCOME_CATEGORIES, ...options });

describe("parseCsv", () => {
  it("handles quotes, escaped quotes, commas and line breaks inside quotes", () => {
    const rows = parseCsv('\uFEFFName,Amount\r\n"Tea, large",4\n"Say ""hi""\nthere",5\n');
    expect(rows).toEqual([["Name", "Amount"], ["Tea, large", "4"], ['Say "hi"\nthere', "5"]]);
  });

  it("reads semicolon files", () => {
    expect(parseCsv("Name;Amount\nTea;4")).toEqual([["Name", "Amount"], ["Tea", "4"]]);
  });
});

describe("parseAmount", () => {
  it.each([
    ["450", 450],
    ["₹ 1,234.50", 1234.5],
    ["1,23,456.00", 123456],
    ["(20.00)", -20],
    ["-15", -15],
    ["12,50", 12.5],
    ["1.234,50", 1234.5],
  ])("reads %s", (raw, expected) => {
    expect(parseAmount(raw)).toBe(expected);
  });

  it("rejects text", () => {
    expect(parseAmount("abc")).toBeNaN();
    expect(parseAmount("")).toBeNaN();
  });
});

describe("parseDate", () => {
  it("reads common formats", () => {
    expect(parseDate("2026-03-04")).toBe("2026-03-04");
    expect(parseDate("'2026-03-04")).toBe("2026-03-04");
    expect(parseDate("04/03/2026", "dmy")).toBe("2026-03-04");
    expect(parseDate("03/04/2026", "mdy")).toBe("2026-03-04");
    expect(parseDate("4 Mar 2026")).toBe("2026-03-04");
    expect(parseDate("Mar 4, 2026")).toBe("2026-03-04");
    expect(parseDate("04-03-26")).toBe("2026-03-04");
  });

  it("rejects impossible dates", () => {
    expect(parseDate("31/02/2026")).toBeNull();
    expect(parseDate("someday")).toBeNull();
  });
});

describe("detectColumns", () => {
  it("does not mistake a date column for the name", () => {
    expect(detectColumns(["Transaction Date", "Narration", "Withdrawal", "Deposit"])).toEqual({
      date: 0,
      name: 1,
      debit: 2,
      credit: 3,
    });
  });

  it("needs a name, a date and an amount", () => {
    expect(detectColumns(["Name", "Date"])).toBeNull();
  });
});

describe("prepareImport", () => {
  it("imports a simple file and keeps known categories", () => {
    const result = prepare("Name,Amount,Category,Date\nLunch,12.5,food,2026-03-04\nBus,2,Transport,2026-03-05");
    expect(result.error).toBe("");
    expect(result.entries).toEqual([
      { name: "Lunch", amount: 12.5, category: "Food", date: "2026-03-04", isRecurring: false },
      { name: "Bus", amount: 2, category: "Transport", date: "2026-03-05", isRecurring: false },
    ]);
  });

  it("collects unknown categories to add, and uses Other when empty", () => {
    const result = prepare("Name,Amount,Category,Date\nVet,40,Pets,2026-03-04\nMisc,3,,2026-03-04");
    expect(result.newCategories).toEqual(["Pets"]);
    expect(result.entries[1].category).toBe("Other");
  });

  it("reads bank statements with withdrawal and deposit columns", () => {
    const csv = "Date,Narration,Withdrawal,Deposit\n15/03/2026,ATM,500,\n31/03/2026,SALARY MARCH,,50000";
    const result = prepare(csv);
    expect(result.entries).toEqual([
      { name: "ATM", amount: 500, category: "Other", date: "2026-03-15", isRecurring: false },
      { name: "SALARY MARCH", amount: 50000, category: "Other income", date: "2026-03-31", isRecurring: false, type: "income" },
    ]);
  });

  it("works out month-first dates from the file", () => {
    const result = prepare("Name,Amount,Date\nA,1,03/25/2026\nB,1,04/02/2026");
    expect(result.dateOrder).toBe("mdy");
    expect(result.entries.map((e) => e.date)).toEqual(["2026-03-25", "2026-04-02"]);
  });

  it("flags dates that could be either order", () => {
    const result = prepare("Name,Amount,Date\nA,1,03/04/2026");
    expect(result.isDateOrderAmbiguous).toBe(true);
    expect(result.entries[0].date).toBe("2026-04-03");
    expect(prepare("Name,Amount,Date\nA,1,03/04/2026", { dateOrder: "mdy" }).entries[0].date).toBe("2026-03-04");
  });

  it("skips entries already in the ledger and explains bad rows", () => {
    const existing = [{ name: "Lunch", amount: 12.5, category: "Food", date: "2026-03-04" }];
    const result = prepare("Name,Amount,Date\nlunch,12.50,2026-03-04\n,5,2026-03-04\nTea,abc,2026-03-04\nCake,3,soon", { existing });
    expect(result.duplicates).toBe(1);
    expect(result.entries).toEqual([]);
    expect(result.problems).toEqual([
      { line: 3, reason: "No name or description" },
      { line: 4, reason: "Amount is missing or not a number" },
      { line: 5, reason: "Date could not be read" },
    ]);
  });

  it("explains a file without recognisable columns", () => {
    expect(prepare("foo,bar\n1,2").error).toMatch(/could not find the columns/);
  });

  it("re-imports ExoVault's own export, skipping its headings and totals", () => {
    const exported = buildCsvRows(
      [
        { name: "Rent", amount: 900, category: "Bills", date: "2026-02-01", isRecurring: true },
        { name: "Pay", amount: 3000, category: "Salary", date: "2026-02-28", type: "income" },
        { name: "Tea", amount: 4, category: "Food", date: "2026-03-02" },
      ],
      "All"
    )
      .map((row) => row.join(","))
      .join("\n");

    const result = prepare(exported);
    expect(result.problems).toEqual([]);
    expect(result.entries.map((e) => [e.name, e.amount, e.date, e.type ?? "expense"])).toEqual([
      ["Rent", 900, "2026-02-01", "expense"],
      ["Pay", 3000, "2026-02-28", "income"],
      ["Tea", 4, "2026-03-02", "expense"],
    ]);
  });
});

describe("buildCsvRows", () => {
  it("totals spending and income separately", () => {
    const rows = buildCsvRows(
      [
        { name: "Tea", amount: 4, category: "Food", date: "2026-03-02" },
        { name: "Pay", amount: 100, category: "Salary", date: "2026-03-28", type: "income" },
      ],
      "2026-03"
    );
    expect(rows[0]).toEqual(["Name", "Amount", "Category", "Date", "Type", "Recurring"]);
    const labels = rows.map((r) => r[0]);
    expect(labels).toContain('"TOTAL SPENT"');
    expect(rows.find((r) => r[0] === '"NET (INCOME - SPENT)"')[1]).toBe("96.00");
  });

  it("adds month subtotals for a full-history export", () => {
    const rows = buildCsvRows(
      [
        { name: "A", amount: 1, category: "Food", date: "2026-01-02" },
        { name: "B", amount: 2, category: "Food", date: "2026-02-02" },
      ],
      "All"
    );
    expect(rows.filter((r) => String(r[0]).startsWith('"Month Subtotal'))).toHaveLength(2);
  });
});

describe("cash flow", () => {
  const expenses = [
    { amount: 300, date: "2026-03-05" },
    { amount: 50, date: "2026-02-05" },
  ];
  const incomes = [{ amount: 1000, date: "2026-03-01", type: "income" }];

  it("summarises one period", () => {
    expect(summarizeCashFlow(expenses, incomes, "2026-03")).toEqual({ income: 1000, spent: 300, net: 700, savingsRate: 70 });
    expect(summarizeCashFlow(expenses, [], "2026-02").savingsRate).toBeNull();
  });

  it("finds the last month of a period, capped at today", () => {
    expect(lastMonthOfPeriod("2026-Q1", "2026-12")).toBe("2026-03");
    expect(lastMonthOfPeriod("2026", "2026-07")).toBe("2026-07");
    expect(lastMonthOfPeriod("All", "2026-07")).toBe("2026-07");
  });

  it("lists months oldest first, across a year boundary", () => {
    const rows = monthlyCashFlow(expenses, incomes, "2026-01", 3);
    expect(rows.map((r) => r.month)).toEqual(["2025-11", "2025-12", "2026-01"]);
  });
});
