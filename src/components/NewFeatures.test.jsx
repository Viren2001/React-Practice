import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import OnboardingWizard from "./OnboardingWizard";
import Login from "../pages/Login";
import { googleErrorMessage } from "../utils/authErrors";

const auth = {
  login: vi.fn(),
  resetPassword: vi.fn(),
  loginWithGoogle: vi.fn(),
};

vi.mock("../contexts/AuthContext", () => ({
  useAuth: () => auth,
  hasPasswordSignIn: () => true,
}));

vi.mock("../contexts/ThemeContext", () => ({
  useTheme: () => ({ isDarkMode: false, toggleTheme: vi.fn() }),
}));

describe("OnboardingWizard", () => {
  const renderWizard = (onFinish = vi.fn().mockResolvedValue(true)) => {
    render(
      <MemoryRouter>
        <OnboardingWizard email="asha@example.com" defaultCategories={["Food", "Bills"]} onFinish={onFinish} />
      </MemoryRouter>
    );
    return onFinish;
  };

  it("walks through the steps and saves the choices", async () => {
    const onFinish = renderWizard();
    expect(screen.getByRole("heading", { name: "Welcome, Asha!" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Let's start/ }));
    fireEvent.click(await screen.findByRole("button", { name: /USD/ }));
    fireEvent.change(screen.getByLabelText(/Monthly budget/), { target: { value: "2500" } });
    fireEvent.click(screen.getByRole("button", { name: /Continue/ }));

    fireEvent.change(await screen.findByLabelText(/Add a category/), { target: { value: "Pets" } });
    fireEvent.click(screen.getByRole("button", { name: /^Add$/ }));
    expect(screen.getByRole("button", { name: "Remove Pets" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Continue/ }));

    expect(await screen.findByText("$2,500")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Go to dashboard/ }));

    await waitFor(() =>
      expect(onFinish).toHaveBeenCalledWith({ currency: "$", monthlyBudget: 2500, categories: ["Food", "Bills", "Pets"] })
    );
  });

  it("rejects a negative budget and a duplicate category", async () => {
    renderWizard();
    fireEvent.click(screen.getByRole("button", { name: /Let's start/ }));
    fireEvent.change(await screen.findByLabelText(/Monthly budget/), { target: { value: "-5" } });
    fireEvent.click(screen.getByRole("button", { name: /Continue/ }));
    expect(screen.getByText(/zero or more/)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Monthly budget/), { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: /Continue/ }));
    fireEvent.change(await screen.findByLabelText(/Add a category/), { target: { value: "food" } });
    fireEvent.click(screen.getByRole("button", { name: /^Add$/ }));
    expect(screen.getByText(/already in your list/)).toBeInTheDocument();
  });

  it("can be skipped, saving the defaults", async () => {
    const onFinish = renderWizard();
    fireEvent.click(screen.getByRole("button", { name: "Skip setup" }));
    await waitFor(() =>
      expect(onFinish).toHaveBeenCalledWith({ currency: "₹", monthlyBudget: 0, categories: ["Food", "Bills"] })
    );
  });
});

describe("Login forgot password", () => {
  beforeEach(() => {
    auth.resetPassword.mockReset();
  });

  const renderLogin = () =>
    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>
    );

  it("sends a reset link and confirms without revealing whether the account exists", async () => {
    auth.resetPassword.mockResolvedValue();
    renderLogin();
    fireEvent.click(screen.getByRole("button", { name: "Forgot password?" }));
    expect(screen.getByRole("heading", { name: "Reset password" })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "asha@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Send reset link" }));

    await waitFor(() => expect(auth.resetPassword).toHaveBeenCalledWith("asha@example.com"));
    expect(await screen.findByText("Check your inbox")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Back to sign in/ }));
    expect(screen.getByRole("heading", { name: "Sign in" })).toBeInTheDocument();
  });

  it("checks the email before sending", () => {
    renderLogin();
    fireEvent.click(screen.getByRole("button", { name: "Forgot password?" }));
    fireEvent.click(screen.getByRole("button", { name: "Send reset link" }));
    expect(screen.getByText("Email address is required.")).toBeInTheDocument();
    expect(auth.resetPassword).not.toHaveBeenCalled();
  });

  it("offers Google sign-in", () => {
    renderLogin();
    expect(screen.getByRole("button", { name: "Continue with Google" })).toBeInTheDocument();
  });
});

describe("googleErrorMessage", () => {
  it("stays quiet when the user closes the popup", () => {
    expect(googleErrorMessage({ code: "auth/popup-closed-by-user" })).toBeNull();
    expect(googleErrorMessage({ code: "auth/popup-blocked" })).toMatch(/pop-ups/);
  });
});
