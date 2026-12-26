/* eslint-disable react-refresh/only-export-components */
// Dev-only preview of the signed-in pages with sample data, opened at /design-preview.html.
// It is not part of the production build (only index.html is built).
import React, { useState } from "react";
import ReactDOM from "react-dom/client";
import { createMemoryRouter, RouterProvider, useLocation, Outlet, useOutletContext } from "react-router-dom";
import { MotionConfig } from "framer-motion";
import { ThemeProvider } from "../contexts/ThemeContext";
import { AuthProvider } from "../contexts/AuthContext";
import { ToastProvider } from "../contexts/ToastContext";
import Sidebar from "../components/Sidebar";
import VaultFooter from "../components/VaultFooter";
import { DEFAULT_CATEGORIES } from "../utils/categories";
import Dashboard from "../pages/Dashboard";
import Expenses from "../pages/Expenses";
import Reports from "../pages/Reports";
import Settings from "../pages/Settings";
import NotFound from "../pages/NotFound";
import Login from "../pages/Login";
import Signup from "../pages/Signup";
import OnboardingWizard from "../components/OnboardingWizard";
import AIAssistant from "../components/AIAssistant";
import { INCOME_CATEGORIES } from "../utils/transactionTypes";
import "../index.css";
import "../App.css";
import "../styles/Auth.css";
import "../styles/app-shell.css";
import "../styles/studio.css";
import "../styles/vault.css";

const params = new URLSearchParams(window.location.search);
const page = params.get("page") || "dashboard";
const isEmpty = params.has("empty");
const isStress = params.has("stress"); // long names, huge amounts, every category

const CATEGORIES = DEFAULT_CATEGORIES;
const now = new Date();
const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
const pym = `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, "0")}`;
const day = (d, m = ym) => `${m}-${String(Math.min(d, 28)).padStart(2, "0")}`;

const SAMPLE = [
  ["Rent", 14000, "Housing", 1, true],
  ["Groceries at FreshMart", 1845, "Food", 2],
  ["Metro card top-up", 500, "Transport", 3],
  ["Internet bill", 1199, "Bills", 5, true],
  ["Pharmacy", 385, "Health", 6],
  ["Coffee with Riya", 450, "Food", 8],
  ["Movie night", 760, "Entertainment", 9],
  ["Online course", 2499, "Education", 10],
  ["Electricity", 2140, "Bills", 11],
  ["Cab home", 320, "Transport", 12],
  ["New headphones", 3299, "Shopping", 13],
  ["Lunch", 260, "Food", 14],
];
const expenses = isEmpty
  ? []
  : [
      ...SAMPLE.map(([name, amount, category, d, recurring], i) => ({
        id: `e${i}`, name, amount, category, date: day(Math.min(d, now.getDate())), recurring: Boolean(recurring),
        ...(recurring ? { frequency: "monthly" } : {}),
      })),
      ...SAMPLE.map(([name, amount, category, d], i) => ({
        id: `p${i}`, name, amount: Math.round(amount * (0.8 + (i % 4) * 0.12)), category, date: day(d, pym),
      })),
    ];
if (isStress) {
  CATEGORIES.forEach((category, i) =>
    expenses.push({
      id: `s${i}`, name: `A very long description for ${category} bought at Shri Krishna Superstore`, category,
      amount: 1234567.89 / (i + 1), date: day(1 + (i % Math.min(now.getDate(), 6))), isRecurring: i % 3 === 0,
    })
  );
}
const incomes = isEmpty
  ? []
  : [
      { id: "i1", name: "Salary", amount: 62000, category: "Salary", date: day(1), type: "income" },
      { id: "i2", name: "Logo design", amount: 8500, category: "Freelance", date: day(Math.min(9, now.getDate())), type: "income" },
      { id: "i3", name: "Salary", amount: 62000, category: "Salary", date: day(1, pym), type: "income" },
    ];

const noop = async () => true;

function Shell() {
  const location = useLocation();
  const [month, setMonth] = useState(ym);
  const [category, setCategory] = useState("All");
  const ctx = {
    isAppVisible: true, expenses, incomes, incomeCategories: INCOME_CATEGORIES, importTransactions: noop,
    deleteAccountData: noop, isExpensesLoaded: !params.has("loading"), isSettingsLoaded: true, isSyncing: false,
    syncError: params.has("error") ? "We couldn't reach the server. Your changes are saved on this device." : "",
    retrySync: () => {}, month, setMonth, budget: 30000, updateBudget: noop, updateThreshold: noop,
    saveSettings: noop, settingsDocId: "x", categoryBudgets: { Food: 6000, Shopping: 3000 }, currency: "₹",
    alertThreshold: 80, addExpense: noop, editExpense: noop, deleteExpense: noop, deleteMultipleExpenses: noop,
    deleteAllExpenses: noop, categories: CATEGORIES, addCategory: noop, deleteCategory: noop, category, setCategory,
  };
  const isAuth = ["/login", "/signup"].includes(location.pathname);
  const pageEl = <Outlet context={ctx} />;
  if (isAuth) return pageEl;
  return (
    <div className="app-container">
      <Sidebar />
      <AIAssistant expenses={expenses} addExpense={noop} categories={CATEGORIES} currency="₹" />
      <main className="main-content">{pageEl}</main>
      <VaultFooter />
      {page === "onboarding" && (
        <OnboardingWizard email="asha@example.com" defaultCategories={CATEGORIES} onFinish={noop} />
      )}
    </div>
  );
}

const PATHS = { dashboard: "/", onboarding: "/", expenses: "/expenses", reports: "/reports", settings: "/settings", login: "/login", signup: "/signup", notfound: "/nope" };

function Ctx({ page }) {
  const PageComponent = page;
  return <PageComponent {...useOutletContext()} />;
}
const router = createMemoryRouter(
  [{ path: "/", element: <Shell />, children: [
    { index: true, element: <Ctx page={Dashboard} /> },
    { path: "expenses", element: <Ctx page={Expenses} /> },
    { path: "reports", element: <Ctx page={Reports} /> },
    { path: "settings", element: <Ctx page={Settings} /> },
    { path: "login", element: <Login /> },
    { path: "signup", element: <Signup /> },
    { path: "*", element: <NotFound /> },
  ] }],
  { initialEntries: [PATHS[page] || "/"] }
);

ReactDOM.createRoot(document.getElementById("root")).render(
  <MotionConfig reducedMotion="user">
    <ThemeProvider>
      <AuthProvider>
        <ToastProvider>
          <RouterProvider router={router} />
        </ToastProvider>
      </AuthProvider>
    </ThemeProvider>
  </MotionConfig>
);
