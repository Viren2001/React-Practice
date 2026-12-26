import { describe, expect, it } from "vitest";
import { KEYWORD_ENTRIES, autoCategorize } from "./autoCategorize";
import { DEFAULT_CATEGORIES } from "./categories";
import { parseExpenseOffline } from "./expenseParsing";

describe("autoCategorize", () => {
  it.each([
    ["McDonald's", "Food"],
    ["Uber Eats order", "Food"],
    ["Uber to airport", "Travel"],
    ["Uber", "Transport"],
    ["UPI/OLA123", "Transport"],
    ["Sabzi and doodh", "Groceries"],
    ["2kg tomatoes", "Groceries"],
    ["Blinkit", "Groceries"],
    ["Petrol", "Transport"],
    ["IndiGo flight", "Travel"],
    ["H&M", "Shopping"],
    ["AT&T", "Bills"],
    ["Electricity bill", "Bills"],
    ["Mobile recharge", "Bills"],
    ["Amazon", "Shopping"],
    ["Amazon Prime", "Subscriptions"],
    ["Disney+", "Subscriptions"],
    ["PS5 game", "Entertainment"],
    ["Tata 1mg", "Health"],
    ["Haircut", "Personal Care"],
    ["House rent", "Housing"],
    ["Dog food", "Pets"],
    ["Baby food", "Kids"],
    ["Birthday gift", "Gifts & Donations"],
    ["Credit card bill", "Loans & EMI"],
    ["SIP", "Savings"],
    ["School fees", "Education"],
    ["Client lunch", "Work"],
  ])("puts %s in %s", (name, category) => {
    expect(autoCategorize(name)).toBe(category);
  });

  it("matches whole words, not parts of words", () => {
    expect(autoCategorize("Business")).toBe("Work"); // not "bus"
    expect(autoCategorize("Barber")).toBe("Personal Care"); // not "bar"
    expect(autoCategorize("Parent")).toBeNull(); // not "rent"
    expect(autoCategorize("")).toBeNull();
  });

  it("only suggests categories the account has", () => {
    expect(autoCategorize("Blinkit", ["Food", "Other"])).toBe("Food");
    expect(autoCategorize("Dog food", ["Food", "Other"])).toBe("Food");
    expect(autoCategorize("Haircut", ["Food", "Other"])).toBeNull();
  });

  it("lists each keyword once, under a default category", () => {
    const words = KEYWORD_ENTRIES.map(([word]) => word);
    expect(words.filter((word, i) => !word || words.indexOf(word) !== i)).toEqual([]);
    expect(KEYWORD_ENTRIES.filter(([, category]) => !DEFAULT_CATEGORIES.includes(category))).toEqual([]);
  });

  it("is used by the offline sentence parser", () => {
    expect(parseExpenseOffline("Spent 300 on dog food").category).toBe("Pets");
    expect(parseExpenseOffline("Spent 300 on blinkit", ["Food"]).category).toBe("Food");
  });
});
