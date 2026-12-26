import React, { useState, useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { DURATION, EASE, collapseDrawer } from "../utils/motionPresets";
import PageHeader from "../components/PageHeader";
import ExpenseForm from "../components/ExpenseForm";
import EditExpenseModal from "../components/EditExpenseModal";
import ConfirmDialog from "../components/ConfirmDialog";
import EmptyState from "../components/EmptyState";
import Skeleton, { ExpenseListSkeleton } from "../components/Skeleton";
import { getCategoryIcon } from "../utils/categoryIcons";
import { useToast } from "../contexts/ToastContext";
import MonthSelector from "../components/MonthSelector";
import CustomDropdown from "../components/CustomDropdown";
import { DialMark } from "../components/landing/Wordmark";
import { formatPeriodLabel, isDateInPeriod, parseLocalDate } from "../utils/dateUtils";
import {
  Search,
  Pencil,
  Trash2,
  RefreshCw,
  Download,
  Layers,
  Plus,
  X,
  Filter,
  Check,
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
} from "lucide-react";
import { exportToCSV } from "../utils/exportCSV";
import { INCOME_TYPE } from "../utils/transactionTypes";

const SPENDING = "expense";

function Expenses({
  expenses = [],
  incomes = [],
  incomeCategories = [],
  isExpensesLoaded = true,
  syncError = "",
  retrySync,
  addExpense,
  editExpense,
  deleteExpense,
  deleteMultipleExpenses,
  deleteAllExpenses,
  categories = [],
  addCategory,
  deleteCategory,
  category,
  setCategory,
  month,
  setMonth,
  currency = "₹",
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  // Which list is on screen: spending or income. A ?new=income link opens straight onto income.
  const [kind, setKind] = useState(() => (searchParams.get("new") === INCOME_TYPE ? INCOME_TYPE : SPENDING));
  const isIncomeView = kind === INCOME_TYPE;
  const entries = isIncomeView ? incomes : expenses;
  const entryCategories = isIncomeView ? incomeCategories : categories;
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sortBy, setSortBy] = useState("date-desc");
  const [selectedIds, setSelectedIds] = useState([]);
  const [editingExpense, setEditingExpense] = useState(null);
  const [showForm, setShowForm] = useState(() => searchParams.has("new"));
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  const [minAmount, setMinAmount] = useState("");
  const [maxAmount, setMaxAmount] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [confirmMode, setConfirmMode] = useState(null); // null | 'selected' | 'all'
  const [expenseToDelete, setExpenseToDelete] = useState(null);
  const searchInputRef = useRef(null);
  const toast = useToast();

  // The "Add an entry" button links here with ?new=, also while this page is already open.
  const newParam = searchParams.get("new");
  if (newParam && !showForm) {
    setShowForm(true);
    if (newParam === INCOME_TYPE && kind !== INCOME_TYPE) setKind(INCOME_TYPE);
  }

  // A ?new= link has done its job once the form is open; drop it so a refresh does not reopen it.
  useEffect(() => {
    if (!searchParams.has("new")) return;
    const next = new URLSearchParams(searchParams);
    next.delete("new");
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams]);

  const switchKind = (nextKind) => {
    if (nextKind === kind) return;
    setKind(nextKind);
    setCategory("All");
    setSelectedIds([]);
    setEditingExpense(null);
  };

  // Debounce search input (200ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 200);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Global keyboard shortcuts: N (new), / (focus search), Esc (close)
  useEffect(() => {
    const handleKeyDown = (e) => {
      const active = document.activeElement;
      const isInput =
        active?.tagName === "INPUT" ||
        active?.tagName === "TEXTAREA" ||
        active?.tagName === "SELECT";

      if (e.key === "n" && !e.ctrlKey && !e.metaKey && !e.altKey && !isInput && !editingExpense && !confirmMode && !expenseToDelete) {
        e.preventDefault();
        setShowForm(true);
        setTimeout(() => {
          document.getElementById("expense-name-input")?.focus();
        }, 80);
      } else if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey && !isInput && !editingExpense && !confirmMode && !expenseToDelete) {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === "Escape") {
        setShowForm(false);
        setEditingExpense(null);
        setConfirmMode(null);
        setExpenseToDelete(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [editingExpense, confirmMode, expenseToDelete]);

  const searchTerm = debouncedSearch.toLowerCase();
  const filteredExpenses = entries.filter((exp) => {
    const amt = Number(exp.amount);
    const expDate = exp.date;

    const matchesMonth = isDateInPeriod(expDate, month);
    const matchesCategory = category === "All" || exp.category === category;
    // Matches the name, the category, or the amount as typed (e.g. "450" or "450.5").
    const matchesSearch =
      !searchTerm ||
      exp.name?.toLowerCase().includes(searchTerm) ||
      exp.category?.toLowerCase().includes(searchTerm) ||
      String(exp.amount ?? "").includes(searchTerm);

    const matchesMinAmount = minAmount === "" || amt >= Number(minAmount);
    const matchesMaxAmount = maxAmount === "" || amt <= Number(maxAmount);
    const matchesStartDate = startDate === "" || (expDate && expDate >= startDate);
    const matchesEndDate = endDate === "" || (expDate && expDate <= endDate);

    return (
      matchesMonth &&
      matchesCategory &&
      matchesSearch &&
      matchesMinAmount &&
      matchesMaxAmount &&
      matchesStartDate &&
      matchesEndDate
    );
  });

  const resetFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setCategory("All");
    setMonth(`${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}`);
    setMinAmount("");
    setMaxAmount("");
    setStartDate("");
    setEndDate("");
    toast?.info("Filters reset");
  };

  const isFilterActive = Boolean(
    searchInput || category !== "All" || minAmount || maxAmount || startDate || endDate
  );

  const sortedExpenses = [...filteredExpenses].sort((a, b) => {
    if (sortBy === "date-desc") return parseLocalDate(b.date) - parseLocalDate(a.date);
    if (sortBy === "date-asc") return parseLocalDate(a.date) - parseLocalDate(b.date);
    if (sortBy === "amount-desc") return Number(b.amount) - Number(a.amount);
    if (sortBy === "amount-asc") return Number(a.amount) - Number(b.amount);
    return 0;
  });

  // A selection made under other filters must never delete entries that are no longer shown.
  const visibleIds = new Set(sortedExpenses.map((e) => e.id));
  const visibleSelectedIds = selectedIds.filter((id) => visibleIds.has(id));

  const monthlyTotalForFiltered = filteredExpenses.reduce((total, exp) => total + Number(exp.amount), 0);
  const formatMoney = (value) =>
    `${currency}${Number(value).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  // Sorted by date the tape is split into days; sorted by amount it is one run.
  const groups = sortBy.startsWith("date")
    ? sortedExpenses.reduce((days, exp) => {
        if (days.at(-1)?.key !== exp.date) {
          const label = parseLocalDate(exp.date).toLocaleDateString(undefined, {
            weekday: "short",
            day: "numeric",
            month: "short",
            year: "numeric",
          });
          days.push({ key: exp.date, label, total: 0, entries: [] });
        }
        const day = days.at(-1);
        day.entries.push(exp);
        day.total += Number(exp.amount);
        return days;
      }, [])
    : [{ key: "all", label: "", total: 0, entries: sortedExpenses }];

  const usedCategories = Array.from(new Set(entries.map((exp) => exp.category))).filter(Boolean);

  const handleToggleSelection = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
  };

  const handleSelectAll = () => {
    if (visibleSelectedIds.length === sortedExpenses.length && sortedExpenses.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(sortedExpenses.map((e) => e.id));
    }
  };

  const handleAdd = async (expense) => {
    const ok = await addExpense(expense);
    if (ok !== false) {
      toast?.success(isIncomeView ? "Income added" : "Transaction added");
      setShowForm(false);
    }
  };

  const handleEdit = async (id, updatedData) => {
    const ok = await editExpense(id, updatedData);
    if (ok !== false) {
      toast?.success("Transaction updated");
      setEditingExpense(null);
    }
  };

  const handleDelete = async (id) => {
    const ok = await deleteExpense(id);
    if (ok !== false) {
      toast?.success("Transaction deleted");
      setSelectedIds((prev) => prev.filter((i) => i !== id));
    }
  };

  const handleExport = () => {
    if (filteredExpenses.length === 0) {
      toast?.warning("No transactions to export");
      return;
    }
    exportToCSV(filteredExpenses, month);
    toast?.success("CSV exported");
  };

  return (
    <div className="page-container vault-page">
      <PageHeader
        eyebrow="Ledger"
        title={["Everything in,", "everything out."]}
        subtitle="Add what you spend and earn, find any entry in seconds, and download the lot whenever you like."
        actions={
          <>
            <button
              type="button"
              onClick={() => {
                if (expenses.length + incomes.length === 0) {
                  toast?.warning("No transactions to delete");
                  return;
                }
                setConfirmMode("all");
              }}
              className="btn-icon"
              style={{ color: "var(--danger)" }}
              title="Delete all entries"
              aria-label="Delete all entries"
              disabled={expenses.length + incomes.length === 0}
            >
              <Trash2 size={18} />
            </button>
            <button
              type="button"
              onClick={handleExport}
              className="btn-icon"
              title="Download these entries as a CSV file"
              aria-label="Export filtered CSV"
            >
              <Download size={18} />
            </button>
            <button
              type="button"
              onClick={() => setShowForm((v) => !v)}
              className={showForm ? "btn-secondary" : "btn-primary"}
            >
              {showForm ? (
                <>
                  <X size={16} aria-hidden="true" />
                  <span>Close form</span>
                </>
              ) : (
                <>
                  <Plus size={16} aria-hidden="true" />
                  <span>{isIncomeView ? "Add income" : "Add spending"}</span>
                </>
              )}
            </button>
          </>
        }
      />

      {syncError && (
        <div className="status-banner status-banner-error" role="alert">
          <span style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
            <AlertTriangle size={18} aria-hidden="true" />
            <span>{syncError}</span>
          </span>
          {retrySync && (
            <button type="button" className="btn-secondary" onClick={retrySync}>
              <RefreshCw size={15} aria-hidden="true" />
              <span>Retry</span>
            </button>
          )}
        </div>
      )}

      {/* Collapsible Add Form */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            className="card card-static expense-form-card"
            variants={collapseDrawer}
            initial="initial"
            animate="animate"
            exit="exit"
            style={{
              marginBottom: "24px",
              borderColor: "var(--primary)",
              zIndex: 55,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "16px" }}>
              <Plus size={18} color="var(--primary)" aria-hidden="true" />
              <h2 style={{ margin: 0, fontSize: "16px", fontWeight: 700 }}>
                {isIncomeView ? "New income" : "New spending"}
              </h2>
            </div>
            <ExpenseForm
              key={kind}
              kind={kind}
              addExpense={handleAdd}
              categories={entryCategories}
              addCategory={addCategory}
              deleteCategory={deleteCategory}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <div className="tape-layout">
        <aside className="tape-side" aria-label="Find entries">
          <div className="ledger-kind-switch" role="tablist" aria-label="Show spending or income">
            <button
              type="button"
              role="tab"
              aria-selected={!isIncomeView}
              className={!isIncomeView ? "active" : ""}
              onClick={() => switchKind(SPENDING)}
            >
              <ArrowUpRight size={15} aria-hidden="true" />
              <span>Spending</span>
              <span className="ledger-kind-count font-mono-num">{expenses.length}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isIncomeView}
              className={isIncomeView ? "active" : ""}
              onClick={() => switchKind(INCOME_TYPE)}
            >
              <ArrowDownLeft size={15} aria-hidden="true" />
              <span>Income</span>
              <span className="ledger-kind-count font-mono-num">{incomes.length}</span>
            </button>
          </div>

          {/* Summary Bar */}
          <div className="ledger-summary-row">
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              {!isExpensesLoaded ? (
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <Skeleton variant="text" width={118} height={14} />
                </div>
              ) : (
                <span className="ledger-count">
                  <span className="font-mono-num">{sortedExpenses.length}</span>{" "}
                  {sortedExpenses.length === 1 ? "entry" : "entries"}
                </span>
              )}
            </div>
            <div className="ledger-total font-mono-num">
              <span className="ledger-total-label">{isIncomeView ? "Received" : "Total"}</span>
              {!isExpensesLoaded ? (
                <Skeleton variant="text" width={96} height={24} />
              ) : (
                <span>
                  {formatMoney(monthlyTotalForFiltered)}
                </span>
              )}
            </div>
          </div>

          {/* Filter Controls */}
          <div className="tape-filters">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px", flexWrap: "wrap", gap: "12px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <Filter size={16} color="var(--primary)" aria-hidden="true" />
                <h2 className="card-label" style={{ margin: 0 }}>Find entries</h2>
              </div>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => setShowAdvancedFilters((v) => !v)}
                  aria-expanded={showAdvancedFilters}
                >
                  <Layers size={15} aria-hidden="true" />
                  <span>{showAdvancedFilters ? "Fewer filters" : "More filters"}</span>
                </button>
                {isFilterActive && (
                  <button type="button" className="btn-danger-soft" onClick={resetFilters}>
                    <RefreshCw size={14} aria-hidden="true" />
                    <span>Reset</span>
                  </button>
                )}
              </div>
            </div>

            <div className="expense-controls-grid">
              <MonthSelector
                label="Period"
                value={month}
                onChange={(val) => setMonth(val)}
                options={[{ label: "All time", value: "All" }]}
              />

              <CustomDropdown
                label="Category"
                options={["All", ...usedCategories]}
                value={category}
                onChange={(val) => setCategory(val)}
                icon={getCategoryIcon(category)}
                searchable={true}
              />

              <CustomDropdown
                label="Sort by"
                options={["Newest First", "Oldest First", "Highest Price", "Lowest Price"]}
                value={
                  sortBy === "date-desc"
                    ? "Newest First"
                    : sortBy === "date-asc"
                      ? "Oldest First"
                      : sortBy === "amount-desc"
                        ? "Highest Price"
                        : "Lowest Price"
                }
                onChange={(val) => {
                  if (val === "Newest First") setSortBy("date-desc");
                  else if (val === "Oldest First") setSortBy("date-asc");
                  else if (val === "Highest Price") setSortBy("amount-desc");
                  else if (val === "Lowest Price") setSortBy("amount-asc");
                }}
              />
            </div>

            <AnimatePresence>
              {showAdvancedFilters && (
                <motion.div
                  variants={collapseDrawer}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  style={{
                    marginTop: "20px",
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                    gap: "16px",
                    paddingTop: "20px",
                    borderTop: "1px solid var(--border)",
                  }}
                >
                <div className="form-group">
                  <label>Amount range ({currency})</label>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <input
                      type="number"
                      placeholder="Min"
                      aria-label="Minimum amount"
                      value={minAmount}
                      onChange={(e) => setMinAmount(e.target.value)}
                    />
                    <span style={{ color: "var(--text-muted)", fontSize: "13px" }}>to</span>
                    <input
                      type="number"
                      placeholder="Max"
                      aria-label="Maximum amount"
                      value={maxAmount}
                      onChange={(e) => setMaxAmount(e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>Custom dates</label>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <input
                      type="date"
                      aria-label="Start date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                    />
                    <span style={{ color: "var(--text-muted)", fontSize: "13px" }}>to</span>
                    <input
                      type="date"
                      aria-label="End date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                    />
                  </div>
                </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div style={{ marginTop: "16px", position: "relative", display: "flex", alignItems: "center" }}>
              <Search
                size={17}
                style={{ position: "absolute", left: "14px", color: "var(--text-muted)", pointerEvents: "none" }}
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="text"
                aria-label="Search entries by name, category or amount"
                placeholder={isIncomeView ? "Search source, category, amount" : "Search name, category, amount"}
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                style={{ paddingLeft: "42px", paddingRight: searchInput ? "48px" : "14px" }}
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput("");
                    setDebouncedSearch("");
                    searchInputRef.current?.focus();
                  }}
                  aria-label="Clear search"
                  style={{
                    position: "absolute",
                    right: "4px",
                    width: "40px",
                    height: "40px",
                    minHeight: "40px",
                    padding: 0,
                    background: "transparent",
                    color: "var(--text-muted)",
                  }}
                >
                  <X size={16} />
                </button>
              )}
            </div>
          </div>

          <div className="keyboard-hint" style={{ marginBottom: "16px" }}>
            <span>Shortcuts:</span>
            <kbd>N</kbd> <span>new</span>
            <kbd>/</kbd> <span>search</span>
            <kbd>Esc</kbd> <span>close</span>
          </div>
        </aside>

        {/* The tape: every matching entry on one long receipt */}
        <section className="tape" aria-label="Entries">
          <header className="tape-head">
            <DialMark />
            <div>
              <strong>{isIncomeView ? "Money in" : "Money out"}</strong>
              <span>{formatPeriodLabel(month)}</span>
            </div>
            {isExpensesLoaded && sortedExpenses.length > 0 && (
              <button
                type="button"
                className="btn-ghost"
                onClick={handleSelectAll}
                style={{ fontSize: "12px", padding: "6px 12px" }}
              >
                {visibleSelectedIds.length === sortedExpenses.length ? "Deselect all" : "Select all"}
              </button>
            )}
          </header>

        {!isExpensesLoaded ? (
          <ExpenseListSkeleton rows={6} showCheckbox showActions />
        ) : sortedExpenses.length === 0 ? (
          <EmptyState
            type="search"
            title={
              debouncedSearch
                ? "Nothing matches"
                : isIncomeView
                  ? "No income for this period"
                  : "No entries for this period"
            }
            subtitle={
              debouncedSearch
                ? `Nothing matched "${debouncedSearch}". Try a different keyword or reset filters.`
                : isIncomeView
                  ? "Add your salary or any money you received to see what you save each month."
                  : "Add an expense or switch the selected month to view earlier entries."
            }
            action={
              debouncedSearch
                ? { label: "Reset filters", onClick: resetFilters }
                : { label: isIncomeView ? "Add income" : "Add transaction", onClick: () => setShowForm(true) }
            }
          />
        ) : (
          <>
            <div className="tape-days content-reveal">
              {groups.map((group) => (
                <section className="tape-day" key={group.key}>
                  {group.label && (
                    <h3 className="tape-day-head">
                      <span>{group.label}</span>
                      <span className="font-mono-num">{formatMoney(group.total)}</span>
                    </h3>
                  )}
                  <ul className="expense-list">
                    {group.entries.map((exp) => {
                      const isSelected = selectedIds.includes(exp.id);
                      return (
                        <li
                          key={exp.id}
                          className={`expense-item ${isSelected ? "selected" : ""}`}
                        >
                          <div className="expense-item-left">
                            <button
                              type="button"
                              role="checkbox"
                              aria-checked={isSelected}
                              aria-label={`Select ${exp.name}`}
                              className="expense-select-btn"
                              onClick={() => handleToggleSelection(exp.id)}
                            >
                              <span className="expense-select-box" aria-hidden="true">
                                {isSelected && <Check size={13} />}
                              </span>
                            </button>

                            <div className="expense-icon-box" aria-hidden="true">
                              {getCategoryIcon(exp.category)}
                            </div>

                            <div className="expense-item-info">
                              <div className="expense-item-title-row">
                                <span className="expense-item-name">{exp.name}</span>
                                {exp.isRecurring && (
                                  <span className="recurring-badge">
                                    <RefreshCw size={10} aria-hidden="true" />
                                    Recurring
                                  </span>
                                )}
                              </div>
                              <span className="expense-item-meta">
                                {exp.category} ·{" "}
                                {parseLocalDate(exp.date).toLocaleDateString(undefined, {
                                  month: "short",
                                  day: "numeric",
                                  year: "numeric",
                                })}
                              </span>
                            </div>
                          </div>

                          <div className="expense-item-right">
                            <div className={`expense-item-amount${isIncomeView ? " is-income" : ""}`}>
                              {isIncomeView ? "+" : ""}
                              {formatMoney(exp.amount)}
                            </div>
                            <div className="expense-item-actions">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingExpense(exp);
                                  setShowForm(false);
                                }}
                                className="btn-action edit"
                                aria-label={`Edit ${exp.name}`}
                                title="Edit"
                              >
                                <Pencil size={15} />
                              </button>
                              <button
                                type="button"
                                onClick={() => setExpenseToDelete(exp)}
                                className="btn-action delete"
                                aria-label={`Delete ${exp.name}`}
                                title="Delete"
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </div>
            <div className="tape-total">
              <span>{isIncomeView ? "Total received" : "Total spent"}</span>
              <span className="font-mono-num">{formatMoney(monthlyTotalForFiltered)}</span>
            </div>

            <AnimatePresence>
              {visibleSelectedIds.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 12 }}
                  transition={{ duration: DURATION.fast, ease: EASE.out }}
                  className="tape-selection"
                  style={{
                    position: "sticky",
                    background: "var(--bg-sidebar)",
                    color: "var(--text-on-dark)",
                    padding: "12px 16px",
                    borderRadius: "var(--radius-lg)",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    boxShadow: "var(--shadow-lg)",
                    gap: "12px",
                    flexWrap: "wrap",
                    zIndex: 20,
                  }}
                >
                <div style={{ fontWeight: 700, fontSize: "14px" }}>
                  {visibleSelectedIds.length} selected
                </div>
                <div style={{ display: "flex", gap: "8px" }}>
                  <button
                    type="button"
                    onClick={() => setSelectedIds([])}
                    style={{
                      background: "transparent",
                      color: "var(--text-on-dark)",
                      border: "1px solid rgba(244, 241, 234, 0.24)",
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmMode("selected")}
                    style={{ background: "var(--danger)", color: "var(--text-on-accent)" }}
                  >
                    <Trash2 size={15} aria-hidden="true" />
                    <span>Delete selected</span>
                  </button>
                </div>
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}
        </section>
      </div>

      <EditExpenseModal
        expense={editingExpense}
        onSave={handleEdit}
        onClose={() => setEditingExpense(null)}
        categories={entryCategories}
        deleteCategory={isIncomeView ? undefined : deleteCategory}
      />

      <ConfirmDialog
        open={Boolean(expenseToDelete)}
        title={`Delete "${expenseToDelete?.name ?? ""}"?`}
        description={
          expenseToDelete?.isRecurring
            ? "A deleted recurring entry can be added again later. To stop it for good, edit it and turn off Repeat every month instead."
            : "This transaction will be permanently removed from your ledger."
        }
        confirmLabel="Delete"
        onConfirm={async () => {
          const target = expenseToDelete;
          setExpenseToDelete(null);
          await handleDelete(target.id);
        }}
        onCancel={() => setExpenseToDelete(null)}
      />

      <ConfirmDialog
        open={confirmMode === "selected"}
        title={`Delete ${visibleSelectedIds.length} transactions?`}
        description="These entries will be permanently removed from your ledger."
        confirmLabel="Delete selected"
        onConfirm={async () => {
          const ids = visibleSelectedIds;
          setConfirmMode(null);
          const ok = await deleteMultipleExpenses(ids);
          if (ok !== false) {
            toast?.success(`Deleted ${ids.length} transactions`);
            setSelectedIds([]);
          }
        }}
        onCancel={() => setConfirmMode(null)}
      />

      <ConfirmDialog
        open={confirmMode === "all"}
        title="Delete every entry?"
        description="This permanently removes every spending and income entry across all months in your account. This action cannot be undone."
        confirmLabel="Delete everything"
        onConfirm={async () => {
          setConfirmMode(null);
          const ok = await deleteAllExpenses();
          if (ok !== false) {
            toast?.success("All transactions deleted");
            setSelectedIds([]);
          }
        }}
        onCancel={() => setConfirmMode(null)}
      />
    </div>
  );
}

export default Expenses;
