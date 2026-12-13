import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { DURATION, EASE, collapseDrawer, listRow } from "../utils/motionPresets";
import PageHeader from "../components/PageHeader";
import ExpenseForm from "../components/ExpenseForm";
import EditExpenseModal from "../components/EditExpenseModal";
import ConfirmDialog from "../components/ConfirmDialog";
import EmptyState from "../components/EmptyState";
import Skeleton from "../components/Skeleton";
import { getCategoryIcon } from "../utils/categoryIcons";
import { useToast } from "../contexts/ToastContext";
import MonthSelector from "../components/MonthSelector";
import CustomDropdown from "../components/CustomDropdown";
import { isDateInPeriod } from "../utils/dateUtils";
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
  Activity,
  Check,
  AlertTriangle,
} from "lucide-react";
import { exportToCSV } from "../utils/exportCSV";

function Expenses({
  expenses = [],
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
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sortBy, setSortBy] = useState("date-desc");
  const [selectedIds, setSelectedIds] = useState([]);
  const [editingExpense, setEditingExpense] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  const [minAmount, setMinAmount] = useState("");
  const [maxAmount, setMaxAmount] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [confirmMode, setConfirmMode] = useState(null); // null | 'selected' | 'all'
  const searchInputRef = useRef(null);
  const toast = useToast();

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

      if (e.key === "n" && !e.ctrlKey && !e.metaKey && !e.altKey && !isInput && !editingExpense && !confirmMode) {
        e.preventDefault();
        setShowForm(true);
        setTimeout(() => {
          document.getElementById("expense-name-input")?.focus();
        }, 80);
      } else if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey && !isInput && !editingExpense && !confirmMode) {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === "Escape") {
        setShowForm(false);
        setEditingExpense(null);
        setConfirmMode(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [editingExpense, confirmMode]);

  const filteredExpenses = expenses.filter((exp) => {
    const amt = Number(exp.amount);
    const expDate = exp.date;

    const matchesMonth = isDateInPeriod(expDate, month);
    const matchesCategory = category === "All" || exp.category === category;
    const matchesSearch =
      !debouncedSearch || exp.name?.toLowerCase().includes(debouncedSearch.toLowerCase());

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
    if (sortBy === "date-desc") return new Date(b.date) - new Date(a.date);
    if (sortBy === "date-asc") return new Date(a.date) - new Date(b.date);
    if (sortBy === "amount-desc") return Number(b.amount) - Number(a.amount);
    if (sortBy === "amount-asc") return Number(a.amount) - Number(b.amount);
    return 0;
  });

  const monthlyTotalForFiltered = filteredExpenses.reduce((total, exp) => total + Number(exp.amount), 0);
  const usedCategories = Array.from(new Set(expenses.map((exp) => exp.category))).filter(Boolean);

  const handleToggleSelection = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
  };

  const handleSelectAll = () => {
    if (selectedIds.length === sortedExpenses.length && sortedExpenses.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(sortedExpenses.map((e) => e.id));
    }
  };

  const handleAdd = async (expense) => {
    const ok = await addExpense(expense);
    if (ok !== false) {
      toast?.success("Transaction added");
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
    <motion.div
      className="page-container"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
    >
      <PageHeader
        eyebrow="Ledger"
        title="Transactions"
        subtitle="Log purchases, filter by date or price range, and export clean CSV snapshots."
        actions={
          <>
            <button
              type="button"
              onClick={() => {
                if (expenses.length === 0) {
                  toast?.warning("No transactions to delete");
                  return;
                }
                setConfirmMode("all");
              }}
              className="btn-icon"
              style={{ color: "var(--danger)" }}
              title="Clear all transactions"
              aria-label="Clear all transactions"
              disabled={expenses.length === 0}
            >
              <Trash2 size={18} />
            </button>
            <button
              type="button"
              onClick={handleExport}
              className="btn-icon"
              title="Export filtered CSV"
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
                  <span>Add transaction</span>
                </>
              )}
            </button>
          </>
        }
      />

      <div className="keyboard-hint" style={{ marginBottom: "16px" }}>
        <span>Shortcuts:</span>
        <kbd>N</kbd> <span>new</span>
        <kbd>/</kbd> <span>search</span>
        <kbd>Esc</kbd> <span>close</span>
      </div>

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
              <h2 style={{ margin: 0, fontSize: "16px", fontWeight: 700 }}>New transaction</h2>
            </div>
            <ExpenseForm
              addExpense={handleAdd}
              categories={categories}
              addCategory={addCategory}
              deleteCategory={deleteCategory}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Filter Controls */}
      <div className="card card-static" style={{ marginBottom: "24px", zIndex: 45 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px", flexWrap: "wrap", gap: "12px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <Filter size={16} color="var(--primary)" aria-hidden="true" />
            <h2 className="card-label" style={{ margin: 0 }}>Filters &amp; sorting</h2>
          </div>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn-ghost"
              onClick={() => setShowAdvancedFilters((v) => !v)}
              aria-expanded={showAdvancedFilters}
            >
              <Layers size={15} aria-hidden="true" />
              <span>{showAdvancedFilters ? "Hide range filters" : "Amount & date range"}</span>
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
            options={[{ label: "Full History", value: "All" }]}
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
            aria-label="Search transactions by name"
            placeholder="Search transactions by merchant or note..."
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

      {/* Summary Bar */}
      <div className="ledger-summary-row">
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <Layers size={18} color="var(--primary)" aria-hidden="true" />
          <span className="card-label" style={{ margin: 0 }}>
            Showing{" "}
            <span className="font-mono-num" style={{ color: "var(--text-main)" }}>
              {sortedExpenses.length}
            </span>{" "}
            {sortedExpenses.length === 1 ? "entry" : "entries"}
          </span>
        </div>
        <div className="font-mono-num" style={{ fontSize: "22px", fontWeight: 700, color: "var(--primary)", display: "flex", alignItems: "baseline", gap: "8px" }}>
          <span style={{ fontSize: "12px", color: "var(--text-muted)", fontFamily: "var(--font-main)", fontWeight: 700 }}>TOTAL</span>
          <span>
            {currency}
            {monthlyTotalForFiltered.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </span>
        </div>
      </div>

      {/* Expense List */}
      <div className="card card-static">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <Activity size={17} color="var(--primary)" aria-hidden="true" />
            <h3 className="card-label" style={{ margin: 0 }}>Entries</h3>
          </div>
          {sortedExpenses.length > 0 && (
            <button
              type="button"
              className="btn-ghost"
              onClick={handleSelectAll}
              style={{ fontSize: "12px", padding: "6px 12px" }}
            >
              {selectedIds.length === sortedExpenses.length ? "Deselect all" : "Select all"}
            </button>
          )}
        </div>

        {!isExpensesLoaded ? (
          <ul className="expense-list">
            {[1, 2, 3, 4, 5].map((i) => (
              <li key={i} className="expense-item">
                <div style={{ display: "flex", alignItems: "center", gap: "14px", width: "100%" }}>
                  <Skeleton style={{ width: "42px", height: "42px", flexShrink: 0 }} />
                  <div style={{ flex: 1 }}>
                    <Skeleton style={{ width: "32%", height: "15px", marginBottom: "6px" }} />
                    <Skeleton style={{ width: "22%", height: "12px" }} />
                  </div>
                  <Skeleton style={{ width: "78px", height: "18px" }} />
                </div>
              </li>
            ))}
          </ul>
        ) : sortedExpenses.length === 0 ? (
          <EmptyState
            type="search"
            title={debouncedSearch ? "No matching transactions" : "No entries for this period"}
            subtitle={
              debouncedSearch
                ? `Nothing matched "${debouncedSearch}". Try a different keyword or reset filters.`
                : "Add an expense or switch the selected month to view earlier entries."
            }
            action={
              debouncedSearch
                ? { label: "Reset filters", onClick: resetFilters }
                : { label: "Add transaction", onClick: () => setShowForm(true) }
            }
          />
        ) : (
          <>
            <ul className="expense-list" style={{ marginBottom: selectedIds.length > 0 ? "72px" : 0 }}>
              {sortedExpenses.map((exp, idx) => {
                const isSelected = selectedIds.includes(exp.id);
                return (
                  <motion.li
                    key={exp.id}
                    className={`expense-item ${isSelected ? "selected" : ""}`}
                    {...listRow(idx)}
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
                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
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
                          {new Date(exp.date).toLocaleDateString(undefined, {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </span>
                      </div>
                    </div>

                    <div className="expense-item-right">
                      <div className="expense-item-amount">
                        {currency}
                        {Number(exp.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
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
                          onClick={() => handleDelete(exp.id)}
                          className="btn-action delete"
                          aria-label={`Delete ${exp.name}`}
                          title="Delete"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  </motion.li>
                );
              })}
            </ul>

            <AnimatePresence>
              {selectedIds.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 12 }}
                  transition={{ duration: DURATION.fast, ease: EASE.out }}
                  style={{
                    position: "sticky",
                    bottom: "16px",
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
                  {selectedIds.length} selected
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
      </div>

      <EditExpenseModal
        expense={editingExpense}
        onSave={handleEdit}
        onClose={() => setEditingExpense(null)}
        categories={categories}
        deleteCategory={deleteCategory}
      />

      <ConfirmDialog
        open={confirmMode === "selected"}
        title={`Delete ${selectedIds.length} transactions?`}
        description="These entries will be permanently removed from your ledger."
        confirmLabel="Delete selected"
        onConfirm={async () => {
          const count = selectedIds.length;
          setConfirmMode(null);
          const ok = await deleteMultipleExpenses(selectedIds);
          if (ok !== false) {
            toast?.success(`Deleted ${count} transactions`);
            setSelectedIds([]);
          }
        }}
        onCancel={() => setConfirmMode(null)}
      />

      <ConfirmDialog
        open={confirmMode === "all"}
        title="Delete all transactions?"
        description="This permanently removes every transaction across all months in your account. This action cannot be undone."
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
    </motion.div>
  );
}

export default Expenses;
