import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import Expenses from "./Expenses";
import EditExpenseModal from "../components/EditExpenseModal";

const expenses = [
  { id: "a", name: "Coffee", amount: 4, category: "Food", date: "2026-11-03" },
  { id: "b", name: "Train", amount: 9, category: "Transport", date: "2026-12-04" },
];

function renderLedger(props = {}, initialUrl = "/expenses") {
  const handlers = {
    deleteExpense: vi.fn().mockResolvedValue(true),
    deleteMultipleExpenses: vi.fn().mockResolvedValue(true),
  };
  const view = render(
    <MemoryRouter initialEntries={[initialUrl]}>
    <Expenses
      expenses={expenses}
      categories={["Food", "Transport"]}
      category="All"
      setCategory={vi.fn()}
      month="All"
      setMonth={vi.fn()}
      addExpense={vi.fn()}
      editExpense={vi.fn()}
      deleteAllExpenses={vi.fn()}
      {...handlers}
      {...props}
    />
    </MemoryRouter>
  );
  return { ...view, ...handlers };
}

describe("Expenses ledger", () => {
  it("never deletes selected entries that a filter has hidden", async () => {
    const { rerender, deleteMultipleExpenses } = renderLedger();
    fireEvent.click(screen.getByRole("button", { name: "Select all" }));

    // Narrow the ledger to December: Coffee (November) is still selected but no longer shown.
    rerender(
      <MemoryRouter>
      <Expenses
        expenses={expenses}
        categories={["Food", "Transport"]}
        category="All"
        setCategory={vi.fn()}
        month="2026-12"
        setMonth={vi.fn()}
        deleteMultipleExpenses={deleteMultipleExpenses}
      />
      </MemoryRouter>
    );

    expect(screen.getByText("1 selected")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Delete selected/ }));
    const confirmButtons = await screen.findAllByRole("button", { name: "Delete selected" });
    fireEvent.click(confirmButtons.at(-1));
    await waitFor(() => expect(deleteMultipleExpenses).toHaveBeenCalledWith(["b"]));
  });

  it("asks before deleting a single entry", async () => {
    const { deleteExpense } = renderLedger();
    fireEvent.click(screen.getByRole("button", { name: "Delete Coffee" }));
    expect(deleteExpense).not.toHaveBeenCalled();

    fireEvent.click(await screen.findByRole("button", { name: "Delete" }));
    await waitFor(() => expect(deleteExpense).toHaveBeenCalledWith("a"));
  });
});

describe("Expenses ledger income", () => {
  const incomes = [{ id: "i1", name: "Salary", amount: 5000, category: "Salary", date: "2026-12-01", type: "income" }];

  it("switches to the income list and shows income with a plus sign", () => {
    renderLedger({ incomes, incomeCategories: ["Salary", "Other income"] });
    expect(screen.queryByText("Salary", { selector: ".expense-item-name" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: /Income/ }));
    expect(screen.getByText("Salary", { selector: ".expense-item-name" })).toBeInTheDocument();
    expect(screen.getByText(/\+₹/)).toBeInTheDocument();
    expect(screen.queryByText("Coffee")).not.toBeInTheDocument();
  });

  it("opens the income form from a ?new=income link", () => {
    renderLedger({ incomes, incomeCategories: ["Salary", "Other income"] }, "/expenses?new=income");
    expect(screen.getByRole("heading", { name: "New income" })).toBeInTheDocument();
    expect(screen.getByLabelText("Income source")).toBeInTheDocument();
  });

  it("finds entries by category and amount, not only by name", async () => {
    renderLedger();
    fireEvent.change(screen.getByLabelText(/Search transactions/), { target: { value: "transport" } });
    await waitFor(() => expect(screen.queryByText("Coffee")).not.toBeInTheDocument());
    expect(screen.getByText("Train")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Search transactions/), { target: { value: "4" } });
    await waitFor(() => expect(screen.getByText("Coffee")).toBeInTheDocument());
  });
});

describe("EditExpenseModal", () => {
  const rent = { id: "r", name: "Rent", amount: 900, category: "Housing", date: "2026-12-01", isRecurring: true };

  it("stops a recurring entry from repeating", () => {
    const onSave = vi.fn();
    render(<EditExpenseModal expense={rent} onSave={onSave} onClose={vi.fn()} categories={["Housing"]} />);

    fireEvent.click(screen.getByLabelText("Repeat every month"));
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect(onSave).toHaveBeenCalledWith(
      "r",
      expect.objectContaining({ isRecurring: false, recurringStopped: true })
    );
  });

  it("leaves repeating alone when the toggle is untouched", () => {
    const onSave = vi.fn();
    render(<EditExpenseModal expense={rent} onSave={onSave} onClose={vi.fn()} categories={["Housing"]} />);

    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect(onSave.mock.calls[0][1]).not.toHaveProperty("isRecurring");
  });

  it("shows no repeat toggle for a one-off entry", () => {
    render(
      <EditExpenseModal
        expense={{ ...rent, isRecurring: false }}
        onSave={vi.fn()}
        onClose={vi.fn()}
        categories={["Housing"]}
      />
    );
    expect(screen.queryByLabelText("Repeat every month")).not.toBeInTheDocument();
  });
});
