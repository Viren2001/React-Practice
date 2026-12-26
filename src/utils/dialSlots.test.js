import { describe, expect, it } from "vitest";
import { buildDialSlots } from "./dialSlots";

const spend = (date, amount) => ({ id: `${date}-${amount}`, date, amount });
const total = (slots) => slots.reduce((sum, s) => sum + s.total, 0);

describe("buildDialSlots", () => {
  const expenses = [spend("2026-02-01", 10), spend("2026-02-28", 5), spend("2026-02-28", 20), spend("2026-03-31", 7)];

  it("gives a month one stop per day", () => {
    const slots = buildDialSlots("2026-02", expenses, "2026-02-14");
    expect(slots).toHaveLength(28);
    expect(slots.at(-1).entries.map((e) => e.amount)).toEqual([20, 5]);
    expect(slots.findIndex((s) => s.isNow)).toBe(13);
    expect(slots.filter((s) => s.isFuture)).toHaveLength(14);
    expect(total(slots)).toBe(35);
  });

  it("covers every day of a quarter and a year once", () => {
    expect(total(buildDialSlots("2026-Q1", expenses))).toBe(42);
    expect(buildDialSlots("2026", expenses)).toHaveLength(12);
    expect(total(buildDialSlots("2026", expenses))).toBe(42);
  });

  it("spans all time by month and copes with no entries", () => {
    expect(buildDialSlots("All", expenses).map((s) => s.total)).toEqual([35, 7]);
    expect(buildDialSlots("All", [])).toHaveLength(1);
  });
});
