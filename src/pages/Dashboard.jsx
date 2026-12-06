import React, { useState, useEffect, useMemo, useRef } from "react";
import { motion } from "framer-motion";
import PageHeader from "../components/PageHeader";
import { getCategoryIcon } from "../utils/categoryIcons";
import { useNavigate, Link } from "react-router-dom";
import { staggerContainer, staggerItem } from "../utils/motionPresets";
import MonthSelector from "../components/MonthSelector";
import EmptyState from "../components/EmptyState";
import Skeleton from "../components/Skeleton";
import AnimatedCounter from "../components/AnimatedCounter";
import InsightCards from "../components/InsightCards";
import { generateInsights } from "../utils/insightsEngine";
import { isDateInPeriod, formatPeriodLabel, getDaysInPeriod } from "../utils/dateUtils";
import {
  Wallet,
  TrendingDown,
  ArrowRight,
  Activity,
  PieChart as PieChartIcon,
  BarChart3,
  AlertTriangle,
  RefreshCw,
  Pencil,
  Check,
  X,
} from "lucide-react";
import MoneyAnalyzer from "../components/MoneyAnalyzer";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

const CHART_COLORS = [
  "#1B4D3E",
  "#C44D2D",
  "#2D6A4F",
  "#D97706",
  "#2B5B84",
  "#6D597A",
  "#595D62",
  "#8C4A32",
];

function Dashboard({
  expenses = [],
  isExpensesLoaded = true,
  syncError = "",
  retrySync,
  month,
  setMonth,
  budget = 0,
  updateBudget,
  currency = "₹",
  alertThreshold = 80,
}) {
  const navigate = useNavigate();

  const periodExpenses = expenses.filter((exp) => isDateInPeriod(exp.date, month));
  const periodTotal = periodExpenses.reduce((sum, exp) => sum + Number(exp.amount), 0);

  const categoryTotalsArr = useMemo(() => {
    const totals = periodExpenses.reduce((acc, exp) => {
      const cat = exp.category || "Other";
      acc[cat] = (acc[cat] || 0) + Number(exp.amount);
      return acc;
    }, {});
    return Object.entries(totals)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [periodExpenses]);

  const topCategory = categoryTotalsArr[0];

  const chartData = useMemo(() => {
    if (periodExpenses.length === 0) return [];
    const dataMap = {};
    const sorted = [...periodExpenses].sort((a, b) => new Date(a.date) - new Date(b.date));

    sorted.forEach((exp) => {
      const dateStr = exp.date;
      if (!dataMap[dateStr]) dataMap[dateStr] = 0;
      dataMap[dateStr] += Number(exp.amount);
    });

    return Object.entries(dataMap).map(([date, amount]) => {
      const d = new Date(date);
      return {
        date,
        displayDate: d.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
        amount,
      };
    });
  }, [periodExpenses]);

  const daysInPeriod = getDaysInPeriod(month);
  const dailyAvg = daysInPeriod > 0 ? periodTotal / daysInPeriod : 0;

  let effectiveBudget = budget;
  if (month && month !== "All") {
    const parts = month.split("-");
    if (parts.length === 1) effectiveBudget = budget * 12;
    else if (parts[1].startsWith("Q")) effectiveBudget = budget * 3;
  }

  const budgetRatio = effectiveBudget > 0 ? Math.min(periodTotal / effectiveBudget, 1) : 0;
  const budgetPercent = budgetRatio * 100;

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

  // Threshold alert dialog
  const [showBudgetModal, setShowBudgetModal] = useState(false);
  const hasInitialAlertedRef = useRef(false);
  const prevPercentageRef = useRef(0);

  useEffect(() => {
    if (!effectiveBudget) return;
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
  }, [periodTotal, effectiveBudget, alertThreshold]);

  useEffect(() => {
    if (!showBudgetModal) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setShowBudgetModal(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showBudgetModal]);

  const insights = useMemo(() => {
    if (!isExpensesLoaded) return [];
    return generateInsights(expenses, month, effectiveBudget, currency);
  }, [expenses, month, effectiveBudget, currency, isExpensesLoaded]);

  return (
    <div className="page-container">
      <PageHeader
        eyebrow="Overview"
        title="Financial command center"
        subtitle={`Spending, budget pacing, and category spread for ${periodLabel}.`}
        actions={
          <div style={{ width: "min(250px, 100%)", zIndex: 50 }}>
            <MonthSelector
              value={month}
              onChange={setMonth}
              options={[{ label: "Full History", value: "All" }]}
            />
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

      <InsightCards insights={insights} />

      {/* Asymmetric Top Bento: 7fr Primary Spend & Budget Pace / 5fr Stacked Secondary Metrics */}
      <motion.div
        className="dashboard-bento-top"
        variants={staggerContainer}
        initial="initial"
        animate="animate"
      >
        <motion.div variants={staggerItem} className="card card-static dashboard-hero-metric">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "16px", flexWrap: "wrap" }}>
            <div>
              <div className="card-label">Total spend · {periodLabel}</div>
              {!isExpensesLoaded ? (
                <>
                  <Skeleton style={{ width: "210px", height: "42px", marginBottom: "8px" }} />
                  <Skeleton style={{ width: "160px", height: "16px" }} />
                </>
              ) : (
                <>
                  <div
                    className="font-display font-mono-num"
                    style={{
                      fontSize: "clamp(2rem, 4vw, 2.75rem)",
                      fontWeight: 700,
                      letterSpacing: "-0.03em",
                      lineHeight: 1.05,
                      color: "var(--text-main)",
                    }}
                  >
                    <span style={{ color: "var(--primary)", marginRight: "4px" }}>{currency}</span>
                    <AnimatedCounter value={periodTotal} fractionDigits={2} />
                  </div>
                  <div style={{ fontSize: "13px", color: "var(--text-muted)", marginTop: "8px", display: "flex", alignItems: "center", gap: "6px" }}>
                    <Activity size={14} aria-hidden="true" />
                    <span>{periodExpenses.length} recorded transactions</span>
                  </div>
                </>
              )}
            </div>

            {!isEditingBudget ? (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setIsEditingBudget(true)}
                style={{ fontSize: "13px" }}
              >
                <Pencil size={14} aria-hidden="true" />
                <span>Edit monthly cap</span>
              </button>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "6px", maxWidth: "240px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <input
                    type="number"
                    min="0"
                    aria-label="Monthly budget cap"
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
                    style={{ minHeight: "44px", fontFamily: "var(--font-mono)" }}
                  />
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={handleSaveBudget}
                    aria-label="Save budget"
                    style={{ width: "44px", padding: 0, flexShrink: 0 }}
                  >
                    <Check size={16} />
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
                    style={{ width: "44px", padding: 0, flexShrink: 0 }}
                  >
                    <X size={16} />
                  </button>
                </div>
                {budgetError && <span className="field-error">{budgetError}</span>}
              </div>
            )}
          </div>

          {!isExpensesLoaded ? (
            <Skeleton style={{ width: "100%", height: "42px" }} />
          ) : (
            <div style={{ paddingTop: "16px", borderTop: "1px solid var(--border)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "8px", gap: "12px", flexWrap: "wrap" }}>
                <span style={{ fontSize: "13px", fontWeight: 700, color: "var(--text-main)" }}>
                  {month === "All" ? "Target cap" : `${periodLabel} cap`}:{" "}
                  <span className="font-mono-num">
                    {currency}
                    <AnimatedCounter value={effectiveBudget} />
                  </span>
                </span>
                <span
                  className="font-mono-num"
                  style={{
                    fontSize: "13px",
                    fontWeight: 700,
                    color: budgetPercent >= 100 ? "var(--danger)" : "var(--text-muted)",
                  }}
                >
                  {Math.round(budgetPercent)}% used
                </span>
              </div>

              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{
                    transform: `scaleX(${budgetRatio})`,
                    backgroundColor:
                      budgetPercent >= 100
                        ? "var(--danger)"
                        : budgetPercent >= alertThreshold
                        ? "var(--warning)"
                        : "var(--primary)",
                  }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "10px", fontSize: "13px", flexWrap: "wrap", gap: "8px" }}>
                <span className="font-mono-num" style={{ color: effectiveBudget - periodTotal >= 0 ? "var(--text-muted)" : "var(--danger)", fontWeight: 600 }}>
                  {effectiveBudget - periodTotal >= 0
                    ? `${currency}${(effectiveBudget - periodTotal).toLocaleString(undefined, { minimumFractionDigits: 2 })} remaining`
                    : `${currency}${(periodTotal - effectiveBudget).toLocaleString(undefined, { minimumFractionDigits: 2 })} over budget`}
                </span>
                <Link
                  to="/settings"
                  style={{ fontSize: "12px", color: "var(--accent-text)", fontWeight: 700, textDecoration: "none" }}
                >
                  Alert threshold: {alertThreshold}% →
                </Link>
              </div>
            </div>
          )}
        </motion.div>

        <div className="dashboard-secondary-stack">
          <motion.div variants={staggerItem} className="card card-interactive" style={{ flex: 1, display: "flex", alignItems: "center", gap: "16px" }}>
            <div className="expense-icon-box" style={{ width: "48px", height: "48px" }} aria-hidden="true">
              <BarChart3 size={22} />
            </div>
            <div>
              <div className="card-label" style={{ marginBottom: "4px" }}>Average daily spend</div>
              {!isExpensesLoaded ? (
                <Skeleton style={{ width: "120px", height: "28px" }} />
              ) : (
                <div className="stats-value" style={{ fontSize: "1.65rem" }}>
                  {currency}
                  <AnimatedCounter value={dailyAvg} fractionDigits={2} />
                </div>
              )}
            </div>
          </motion.div>

          <motion.div variants={staggerItem} className="card card-interactive" style={{ flex: 1, display: "flex", alignItems: "center", gap: "16px" }}>
            <div
              className="expense-icon-box"
              style={{ width: "48px", height: "48px", background: "var(--accent-soft)", color: "var(--accent-text)" }}
              aria-hidden="true"
            >
              {topCategory ? getCategoryIcon(topCategory.name) : <PieChartIcon size={22} />}
            </div>
            <div style={{ minWidth: 0 }}>
              <div className="card-label" style={{ marginBottom: "4px" }}>Top category</div>
              {!isExpensesLoaded ? (
                <Skeleton style={{ width: "140px", height: "28px" }} />
              ) : (
                <div style={{ fontSize: "1.25rem", fontWeight: 700, color: "var(--text-main)", display: "flex", alignItems: "baseline", gap: "8px", flexWrap: "wrap" }}>
                  <span>{topCategory ? topCategory.name : "None"}</span>
                  {topCategory && periodTotal > 0 && (
                    <span className="font-mono-num" style={{ fontSize: "13px", color: "var(--text-muted)" }}>
                      {Math.round((topCategory.value / periodTotal) * 100)}%
                    </span>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </motion.div>

      {/* Main Visualizations Row */}
      <div className="dashboard-charts-grid">
        <div className="card card-static">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "20px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <TrendingDown size={18} color="var(--primary)" aria-hidden="true" />
              <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 700 }}>Cashflow trend</h3>
            </div>
          </div>
          {!isExpensesLoaded ? (
            <div style={{ height: "280px", display: "flex", alignItems: "flex-end", gap: "10px", paddingBottom: "16px" }}>
              {[40, 70, 45, 90, 60, 80, 50].map((h, i) => (
                <Skeleton key={i} style={{ flex: 1, height: `${h}%` }} />
              ))}
            </div>
          ) : chartData.length > 0 ? (
            <div style={{ height: "280px", width: "100%" }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="var(--primary)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis
                    dataKey="displayDate"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "var(--text-muted)", fontSize: 12, fontWeight: 600 }}
                    dy={8}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "var(--text-muted)", fontSize: 12, fontWeight: 600 }}
                    dx={-4}
                    tickFormatter={(val) => `${currency}${val}`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--bg-card)",
                      borderRadius: "10px",
                      border: "1px solid var(--border-strong)",
                      boxShadow: "var(--shadow-md)",
                      fontWeight: 600,
                      color: "var(--text-main)",
                    }}
                    itemStyle={{ color: "var(--primary)", fontWeight: 700 }}
                    formatter={(value) => [`${currency}${Number(value).toFixed(2)}`, "Spent"]}
                  />
                  <Area
                    type="monotone"
                    dataKey="amount"
                    stroke="var(--primary)"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#colorAmount)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              type="dashboard"
              title="No trend data yet"
              subtitle="Daily spending bars will appear once you log expenses in this period."
              hideAction
            />
          )}
        </div>

        <div className="card card-static" style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "16px" }}>
            <PieChartIcon size={18} color="var(--primary)" aria-hidden="true" />
            <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 700 }}>Category split</h3>
          </div>
          {!isExpensesLoaded ? (
            <div style={{ height: "240px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "16px" }}>
              <Skeleton variant="circle" style={{ width: "150px", height: "150px" }} />
              <div style={{ display: "flex", gap: "10px" }}>
                <Skeleton style={{ width: "48px", height: "16px" }} />
                <Skeleton style={{ width: "48px", height: "16px" }} />
                <Skeleton style={{ width: "48px", height: "16px" }} />
              </div>
            </div>
          ) : categoryTotalsArr.length > 0 ? (
            <>
              <div style={{ height: "210px", width: "100%", margin: "auto 0" }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryTotalsArr}
                      innerRadius={50}
                      outerRadius={80}
                      paddingAngle={3}
                      dataKey="value"
                      stroke="none"
                    >
                      {categoryTotalsArr.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) => [`${currency}${Number(value).toFixed(2)}`, "Spent"]}
                      contentStyle={{
                        backgroundColor: "var(--bg-card)",
                        borderRadius: "10px",
                        border: "1px solid var(--border-strong)",
                        fontWeight: 600,
                        color: "var(--text-main)",
                        boxShadow: "var(--shadow-md)",
                      }}
                      itemStyle={{ color: "var(--text-main)", fontWeight: 700 }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", justifyContent: "center", marginTop: "12px" }}>
                {categoryTotalsArr.slice(0, 4).map((cat, i) => (
                  <div
                    key={cat.name}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      fontSize: "12px",
                      fontWeight: 600,
                      padding: "4px 10px",
                      background: "var(--bg-subtle)",
                      borderRadius: "999px",
                    }}
                  >
                    <span
                      style={{
                        width: "8px",
                        height: "8px",
                        borderRadius: "50%",
                        background: CHART_COLORS[i % CHART_COLORS.length],
                      }}
                    />
                    <span>{cat.name}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <EmptyState
              type="reports"
              title="No distribution data"
              subtitle="Add transactions to see your category split."
              hideAction
            />
          )}
        </div>
      </div>

      {/* Money Analyzer */}
      <MoneyAnalyzer
        expenses={expenses}
        isExpensesLoaded={isExpensesLoaded}
        budget={effectiveBudget}
        currency={currency}
        month={month}
      />

      {/* Recent Transactions */}
      <section className="card card-static">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", gap: "12px", flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <Wallet size={18} color="var(--primary)" aria-hidden="true" />
            <h3 style={{ margin: 0, fontSize: "18px", fontWeight: 700 }}>Recent transactions</h3>
          </div>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => navigate("/expenses")}
          >
            <span>Open ledger</span>
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        </div>

        {!isExpensesLoaded ? (
          <ul className="expense-list">
            {[1, 2, 3].map((i) => (
              <li key={i} className="expense-item">
                <div style={{ display: "flex", alignItems: "center", gap: "14px", width: "100%" }}>
                  <Skeleton style={{ width: "42px", height: "42px", flexShrink: 0 }} />
                  <div style={{ flex: 1 }}>
                    <Skeleton style={{ width: "35%", height: "15px", marginBottom: "6px" }} />
                    <Skeleton style={{ width: "22%", height: "12px" }} />
                  </div>
                  <Skeleton style={{ width: "76px", height: "18px" }} />
                </div>
              </li>
            ))}
          </ul>
        ) : periodExpenses.length === 0 ? (
          <EmptyState
            type="dashboard"
            title="Quiet period"
            subtitle="No expenses logged for this timeframe yet."
            action={{ label: "Add transaction", onClick: () => navigate("/expenses") }}
          />
        ) : (
          <ul className="expense-list">
            {periodExpenses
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
                        {new Date(exp.date).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </div>
                    </div>
                  </div>
                  <div className="expense-item-amount">
                    -{currency}{Number(exp.amount).toFixed(2)}
                  </div>
                </li>
              ))}
          </ul>
        )}
      </section>

      {/* Budget Alert Dialog */}
      {showBudgetModal && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="budget-alert-title"
          onClick={() => setShowBudgetModal(false)}
        >
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="modal-content"
            style={{ maxWidth: "420px", padding: "24px" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "12px", color: periodTotal >= effectiveBudget ? "var(--danger)" : "var(--warning)", marginBottom: "12px" }}>
              <AlertTriangle size={24} aria-hidden="true" />
              <h2 id="budget-alert-title" style={{ margin: 0, fontSize: "20px", fontFamily: "var(--font-display)" }}>
                {periodTotal >= effectiveBudget ? "Budget limit exceeded" : "Budget threshold reached"}
              </h2>
            </div>
            <p style={{ margin: "0 0 20px 0", color: "var(--text-muted)", fontSize: "14px", lineHeight: 1.55 }}>
              {periodTotal >= effectiveBudget
                ? `You have crossed your budget target of ${currency}${effectiveBudget.toLocaleString()}. Review upcoming purchases or adjust your cap in Settings.`
                : `You have used ${Math.round((periodTotal / effectiveBudget) * 100)}% of your budget target for ${periodLabel}.`}
            </p>
            <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
              <button type="button" className="btn-secondary" onClick={() => navigate("/settings")}>
                Adjust cap
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => setShowBudgetModal(false)}
                autoFocus
              >
                Dismiss
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;
