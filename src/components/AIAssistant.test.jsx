import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AIAssistant from "./AIAssistant";

const toast = { success: vi.fn(), error: vi.fn() };
vi.mock("../contexts/ToastContext", () => ({ useToast: () => toast }));
vi.mock("../utils/geminiService", () => ({
  isDemoMode: true,
  chatWithAI: vi.fn(),
  parseExpense: async () => ({ name: "Coffee", amount: 250, category: "Food", date: "2026-02-03" }),
}));

async function proposeExpense(addExpense) {
  Element.prototype.scrollIntoView = vi.fn();
  render(<AIAssistant addExpense={addExpense} categories={["Food"]} />);
  fireEvent.click(screen.getByRole("button", { name: "Open ledger assistant" }));
  fireEvent.change(screen.getByLabelText("Message ledger assistant"), {
    target: { value: "Spent 250 on coffee" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Send message" }));
  return screen.findByRole("button", { name: "Add transaction" });
}

describe("AIAssistant", () => {
  beforeEach(() => vi.clearAllMocks());

  it("saves a proposed expense only once", async () => {
    const addExpense = vi.fn().mockResolvedValue(true);
    const button = await proposeExpense(addExpense);
    fireEvent.click(button);
    fireEvent.click(button);

    expect(await screen.findByRole("button", { name: "Added" })).toBeDisabled();
    expect(addExpense).toHaveBeenCalledTimes(1);
    expect(toast.success).toHaveBeenCalledTimes(1);
  });

  it("does not claim success when saving fails, and allows a retry", async () => {
    const addExpense = vi.fn().mockResolvedValue(false);
    fireEvent.click(await proposeExpense(addExpense));

    expect(await screen.findByRole("button", { name: "Add transaction" })).toBeEnabled();
    expect(toast.success).not.toHaveBeenCalled();
  });
});
