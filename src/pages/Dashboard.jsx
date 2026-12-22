import React, { useState, useEffect, useMemo, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  collapseDrawer,
  modalOverlay,
  modalContent,
} from "../utils/motionPresets";
import PageHeader from "../components/PageHeader";
import { getCategoryIcon } from "../utils/categoryIcons";
import { useNavigate } from "react-router-dom";
import MonthSelector from "../components/MonthSelector";
import EmptyState from "../components/EmptyState";
import { ExpenseListSkeleton } from "../components/Skeleton";
import TelemetryStrip from "../components/TelemetryStrip";
import CumulativeForecastChart from "../components/CumulativeForecastChart";
import ExecutiveBriefCard from "../components/ExecutiveBriefCard";
import CategoryVarianceMatrix from "../components/CategoryVarianceMatrix";
import MoneyAnalyzer from "../components/MoneyAnalyzer";
import CashFlowCard from "../components/CashFlowCard";
import { computeIntelligenceMetrics } from "../utils/intelligenceEngine";
import { exportToCSV } from "../utils/exportCSV";
import { isDateInPeriod, formatPeriodLabel, parseLocalDate, getLocalMonth } from "../utils/dateUtils";
import {
  ArrowRight,
  AlertTriangle,
  RefreshCw,
  Download,
  Check,
  X,
} from "lucide-react";

function Dashboard({
  expenses = [],
  incomes = [],
  isExpensesLoaded = true,
  syncError = "",
  retrySync,
  month,
  setMonth,
  budget = 0,
  updateBudget,
  categoryBudgets = {},
  currency = "₹",
  alertThreshold = 80,
}) {
  const navigate = useNavigate();

  const periodExpenses = useMemo(
    () => expenses.filter((exp) => isDateInPeriod(exp.date, month)),
    [expenses, month]
  );
  const periodTotal = useMemo(
    () => periodExpenses.reduce((sum, exp) => sum + Number(exp.amount), 0),
    [periodExpenses]
  );

  let effectiveBudget = budget;
  if (month && month !== "All") {
    const parts = month.split("-");
    if (parts.length === 1) effectiveBudget = budget * 12;
    else if (parts[1].startsWith("Q")) effectiveBudget = budget * 3;
  }

  // Inline budget edit state with validation
  const [isEditingBudget, setIsEditingBudget] = useState(false);
  const [tempBudget, setTempBudget] = useState(budget);
  const [budgetError, setBudgetError] = useState("");
  useEffect(() => {
    setTempBudget(budget);
  }, [budget]);

  const handleSaveBudget = async () => {
    const numeric = Number(tempBudget);
    if (tempBudget === "" || isNaN(numeric) || numeric < 0) {
      setBudgetError("Enter a valid non-negative budget.");
      return;
    }
    setBudgetError("");
    await updateBudget(numeric);
    setIsEditingBudget(false);
  };

  const periodLabel = formatPeriodLabel(month);
  const isCurrentMonth = month === getLocalMonth();
  const headerTitle = isCurrentMonth
    ? [`${new Date().toLocaleDateString(undefined, { month: "long" })},`, "so far."]
    : month === "All"
    ? ["Everything,", "all time."]
    : ["Looking back at", `${periodLabel}.`];

  // Interactive category filter from the Variance Matrix
  const [selectedCategory, setSelectedCategory] = useState(null);
  useEffect(() => {
    setSelectedCategory(null);
  }, [month]);

  const filteredLedgerExpenses = useMemo(() => {
    if (!selectedCategory) return periodExpenses;
    return periodExpenses.filter((exp) => (exp.category || "Other") === selectedCategory);
  }, [periodExpenses, selectedCategory]);

  // Threshold alert dialog
  const [showBudgetModal, setShowBudgetModal] = useState(false);
  const hasInitialAlertedRef = useRef(false);
  const prevPercentageRef = useRef(0);

  useEffect(() => {
    if (!isExpensesLoaded || !effectiveBudget) return;
    const percentage = (periodTotal / effectiveBudget) * 100;

    if (percentage >= alertThreshold) {
      if (!hasInitialAlertedRef.current) {
        setShowBudgetModal(true);
        hasInitialAlertedRef.current = true;
      } else if (prevPercentageRef.current < alertThreshold && percentage >= alertThreshold) {
        setShowBudgetModal(true);
      } else if (prevPercentageRef.current < 100 && percentage >= 100) {
        setShowBudgetModal(true);
      }
    }
    prevPercentageRef.current = percentage;
  }, [periodTotal, effectiveBudget, alertThreshold, isExpensesLoaded]);

  useEffect(() => {
    if (!showBudgetModal) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setShowBudgetModal(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showBudgetModal]);

  const intel = useMemo(() => {
    if (!isExpensesLoaded) return null;
    return computeIntelligenceMetrics({
      expenses,
      month,
      effectiveBudget,
      categoryBudgets,
      currency,
    });
  }, [expenses, month, effectiveBudget, categoryBudgets, currency, isExpensesLoaded]);

  return (
    <div className="page-container">
      <PageHeader
        eyebrow="Overview"
        title={headerTitle}
        subtitle={
          isCurrentMonth
            ? "What you have spent, what is left, and where the month is heading."
            : `How ${periodLabel} went, category by category.`
        }
        actions={
          <div className="dashboard-header-actions">
            <div className="dashboard-month-wrap" style={{ zIndex: 50 }}>
              <MonthSelector
                value={month}
                onChange={setMonth}
                options={[{ label: "All time", value: "All" }]}
              />
            </div>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => exportToCSV(expenses, month)}
              disabled={periodExpenses.length === 0}
              title="Download this period as a CSV file"
            >
              <Download size={15} aria-hidden="true" />
              <span>Export CSV</span>
            </button>
          </div>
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

      {/* 5-Column KPI Telemetry Strip */}
      <TelemetryStrip
        isLoaded={isExpensesLoaded}
        currency={currency}
        intel={intel}
        effectiveBudget={effectiveBudget}
        onEditBudget={() => setIsEditingBudget((prev) => !prev)}
      />

      {/* Inline Monthly Cap Editor Drawer */}
      <AnimatePresence>
        {isEditingBudget && (
          <motion.div
            className="card card-static budget-inline-editor"
            variants={collapseDrawer}
            initial="initial"
            animate="animate"
            exit="exit"
          >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "16px", flexWrap: "wrap" }}>
            <div>
              <div style={{ fontSize: "14px", fontWeight: 700, color: "var(--text-main)" }}>
                Change your monthly budget
              </div>
              <div style={{ fontSize: "12.5px", color: "var(--text-muted)" }}>
                Used for your safe-to-spend amount and the month-end estimate.
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
              <input
                type="number"
                min="0"
                aria-label="Monthly budget"
                value={tempBudget}
                onChange={(e) => {
                  setTempBudget(e.target.value);
                  setBudgetError("");
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSaveBudget();
                  if (e.key === "Escape") {
                    setTempBudget(budget);
                    setBudgetError("");
                    setIsEditingBudget(false);
                  }
                }}
                autoFocus
                style={{ width: "160px", minHeight: "40px" }}
              />
              <button
                type="button"
                className="btn-primary"
                onClick={handleSaveBudget}
                aria-label="Save budget"
                style={{ minHeight: "40px", padding: "0 14px" }}
              >
                <Check size={15} aria-hidden="true" />
                <span>Save</span>
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setTempBudget(budget);
                  setBudgetError("");
                  setIsEditingBudget(false);
                }}
                aria-label="Cancel editing budget"
                style={{ minHeight: "40px", padding: "0 12px" }}
              >
                <X size={15} aria-hidden="true" />
              </button>
            </div>
          </div>
          {budgetError && (
            <div className="field-error" style={{ marginTop: "8px" }}>
              {budgetError}
            </div>
          )}
          </motion.div>
        )}
      </AnimatePresence>

      <CashFlowCard
        expenses={expenses}
        incomes={incomes}
        month={month}
        periodLabel={periodLabel}
        currency={currency}
        isLoaded={isExpensesLoaded}
      />

      {/* Main 65% / 35% Analytical Grid: Cumulative Forecast + AI Executive Brief */}
      <div className="dashboard-intel-grid">
        <CumulativeForecastChart
          data={intel?.forecastSeries || []}
          isLoaded={isExpensesLoaded}
          effectiveBudget={effectiveBudget}
          currency={currency}
          periodLabel={periodLabel}
          isMonthly={intel?.isMonthly ?? true}
        />

        <ExecutiveBriefCard
          brief={intel?.executiveBrief || []}
          isLoaded={isExpensesLoaded}
          onOpenReports={() => navigate("/reports")}
        />
      </div>

      {/* Full-Width Category Variance & Forecast Matrix */}
      <CategoryVarianceMatrix
        rows={intel?.categoryMatrix || []}
        isLoaded={isExpensesLoaded}
        currency={currency}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
      />

      {/* Money Analyzer (AI Deep Intelligence) */}
      <MoneyAnalyzer
        expenses={expenses}
        isExpensesLoaded={isExpensesLoaded}
        budget={effectiveBudget}
        currency={currency}
        month={month}
      />

      {/* Recent Ledger Transactions */}
      <section className="card card-static">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "18px", gap: "12px", flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <h3 className="ev-section-title">
              {selectedCategory ? `Latest in ${selectedCategory}` : "Latest entries"}
            </h3>
          </div>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => navigate("/expenses")}
          >
            <span>See all entries</span>
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        </div>

        {!isExpensesLoaded ? (
          <ExpenseListSkeleton rows={5} />
        ) : filteredLedgerExpenses.length === 0 ? (
          <EmptyState
            type="dashboard"
            title="Nothing here yet"
            subtitle={
              selectedCategory
                ? `No transactions recorded under ${selectedCategory} for ${periodLabel}.`
                : "No spending logged for this period. Your first entry takes a few seconds."
            }
            action={{ label: "Add an entry", onClick: () => navigate("/expenses?new=1") }}
          />
        ) : (
          <ul className="expense-list content-reveal">
            {filteredLedgerExpenses
              .slice(-6)
              .reverse()
              .map((exp) => (
                <li key={exp.id} className="expense-item">
                  <div className="expense-item-left">
                    <div className="expense-icon-box" aria-hidden="true">
                      {getCategoryIcon(exp.category)}
                    </div>
                    <div className="expense-item-info">
                      <div className="expense-item-name">{exp.name}</div>
                      <div className="expense-item-meta">
                        {exp.category} ·{" "}
                        {parseLocalDate(exp.date).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </div>
                    </div>
                  </div>
                  <div className="expense-item-amount font-mono-num">
                    -{currency}{Number(exp.amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                </li>
              ))}
          </ul>
        )}
      </section>

      {/* Budget Alert Dialog */}
      <AnimatePresence>
        {showBudgetModal && (
          <motion.div
            className="modal-overlay"
            role="dialog"
            aria-modal="true"
            aria-labelledby="budget-alert-title"
            variants={modalOverlay}
            initial="initial"
            animate="animate"
            exit="exit"
            onClick={() => setShowBudgetModal(false)}
          >
            <motion.div
              variants={modalContent}
              initial="initial"
              animate="animate"
              exit="exit"
              className="modal-content"
              style={{ maxWidth: "420px", padding: "24px" }}
              onClick={(e) => e.stopPropagation()}
            >
            <div style={{ display: "flex", alignItems: "center", gap: "12px", color: periodTotal >= effectiveBudget ? "var(--danger)" : "var(--warning)", marginBottom: "12px" }}>
              <AlertTriangle size={24} aria-hidden="true" />
              <h2 id="budget-alert-title" style={{ margin: 0, fontSize: "22px", fontWeight: 600 }}>
                {periodTotal >= effectiveBudget ? "You have gone over budget" : "You are close to your budget"}
              </h2>
            </div>
            <p style={{ margin: "0 0 20px 0", color: "var(--text-muted)", fontSize: "14px", lineHeight: 1.55 }}>
              {periodTotal >= effectiveBudget
                ? `You have spent more than your ${currency}${effectiveBudget.toLocaleString()} budget. Check what is coming up, or change the budget in Settings.`
                : `You have used ${Math.round((periodTotal / effectiveBudget) * 100)}% of your budget for ${periodLabel}.`}
            </p>
            <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
              <button type="button" className="btn-secondary" onClick={() => navigate("/settings")}>
                Change budget
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => setShowBudgetModal(false)}
                autoFocus
              >
                Got it
              </button>
            </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default Dashboard;
