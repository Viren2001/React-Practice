import { useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import Combination from "./Combination";
import DepositWall from "./DepositWall";
import VaultDial from "./VaultDial";
import { buildDialSlots } from "../utils/dialSlots";

const expenses = [
  { id: "a", name: "Lunch", amount: 200, category: "Food", date: "2026-02-03" },
  { id: "b", name: "Snacks", amount: 50, category: "Food", date: "2026-02-03" },
  { id: "c", name: "Bus", amount: 20, category: "Transport", date: "2026-02-28" },
];

function Dial() {
  const [selected, setSelected] = useState(null);
  return (
    <VaultDial
      slots={buildDialSlots("2026-02", expenses, "2026-02-03")}
      selected={selected}
      onSelect={setSelected}
      currency="₹"
      restLabel="Whole month"
    />
  );
}

describe("VaultDial", () => {
  it("turns with the arrow keys, wraps around, and clears", () => {
    render(<Dial />);
    const dial = screen.getByRole("slider");
    expect(dial).toHaveAttribute("aria-valuetext", "Whole month");

    fireEvent.keyDown(dial, { key: "ArrowRight" });
    expect(dial.getAttribute("aria-valuetext")).toContain("₹250 in 2 entries");

    fireEvent.keyDown(dial, { key: "Home" });
    fireEvent.click(screen.getByRole("button", { name: "Previous day" }));
    expect(dial).toHaveAttribute("aria-valuenow", "28");
    expect(dial.getAttribute("aria-valuetext")).toContain("₹20 in 1 entry");

    fireEvent.click(screen.getByRole("button", { name: "Show everything" }));
    expect(dial).toHaveAttribute("aria-valuetext", "Whole month");
  });
});

describe("DepositWall", () => {
  it("orders boxes by total and opens the ledger on that category", () => {
    const onOpenLedger = vi.fn();
    render(<DepositWall expenses={expenses} limits={{ Food: 200 }} onOpenLedger={onOpenLedger} />, { wrapper: MemoryRouter });
    const boxes = screen.getAllByRole("button");
    expect(boxes[0]).toHaveTextContent("Food");
    expect(boxes[0]).toHaveTextContent("₹50 over limit");

    fireEvent.click(boxes[0]);
    expect(screen.getByText("Lunch")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Open in ledger" }));
    expect(onOpenLedger).toHaveBeenCalledWith("Food");
  });
});

describe("Combination", () => {
  it("turns each wheel to the value beside it", () => {
    const set = { setBudget: vi.fn(), setAlertThreshold: vi.fn(), setCurrency: vi.fn(), toggleTheme: vi.fn() };
    render(<Combination budget={30500} alertThreshold={100} currency="₹" isDarkMode={false} {...set} />);

    fireEvent.click(screen.getByRole("button", { name: "Set monthly budget to ₹30,000" }));
    expect(set.setBudget).toHaveBeenCalledWith(30000);
    fireEvent.click(screen.getByRole("button", { name: "Set currency to $" }));
    expect(set.setCurrency).toHaveBeenCalledWith("$");
    fireEvent.click(screen.getByRole("button", { name: "Set alert level to 95%" }));
    expect(set.setAlertThreshold).toHaveBeenCalledWith(95);
    expect(screen.queryByRole("button", { name: /105%/ })).not.toBeInTheDocument();
  });
});
