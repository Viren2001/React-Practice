import React, { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShieldCheck,
  Award,
  Sliders,
  PieChart as PieChartIcon,
  Calculator,
  Compass,
  Wallet,
  TrendingUp,
  Layers,
} from "lucide-react";
import Skeleton from "./Skeleton";
import EmptyState from "./EmptyState";

export default function MoneyAnalyzer({
  expenses = [],
  isExpensesLoaded = true,
  budget = 0,
  currency = "₹",
  month = "All",
}) {
  const [activeTab, setActiveTab] = useState("score");

  const [monthlyIncome, setMonthlyIncome] = useState(budget ? Math.round(budget * 1.3) : 50000);
  const [targetSavingsRate, setTargetSavingsRate] = useState(25);
  const [investmentReturn, setInvestmentReturn] = useState(10);
  const [cutbackPercent, setCutbackPercent] = useState(15);

  const metrics = useMemo(() => {
    const totalSpent = expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
    const count = expenses.length;
    const effectiveBudget = budget > 0 ? budget : totalSpent > 0 ? totalSpent * 1.1 : 30000;

    const catMap = {};
    expenses.forEach((e) => {
      const cat = e.category || "Other";
      catMap[cat] = (catMap[cat] || 0) + Number(e.amount || 0);
    });
    const sortedCats = Object.entries(catMap).sort((a, b) => b[1] - a[1]);
    const topCategory = sortedCats[0] || ["None", 0];

    let budgetScore = 35;
    if (effectiveBudget > 0) {
      const ratio = totalSpent / effectiveBudget;
      if (ratio <= 0.7) budgetScore = 35;
      else if (ratio <= 0.9) budgetScore = 30;
      else if (ratio <= 1.0) budgetScore = 22;
      else if (ratio <= 1.2) budgetScore = 12;
      else budgetScore = 5;
    }

    const daysInMonth = 30;
    const now = new Date();
    const currentDay = Math.max(1, now.getDate());
    const dailyAvg = totalSpent / (month === "All" ? 30 : currentDay);
    const safeDailyLimit = effectiveBudget / daysInMonth;

    let velocityScore = 25;
    if (dailyAvg <= safeDailyLimit) velocityScore = 25;
    else if (dailyAvg <= safeDailyLimit * 1.25) velocityScore = 18;
    else if (dailyAvg <= safeDailyLimit * 1.5) velocityScore = 10;
    else velocityScore = 4;

    let concentrationScore = 20;
    if (totalSpent > 0 && topCategory[1] > 0) {
      const topShare = topCategory[1] / totalSpent;
      if (topShare > 0.5) concentrationScore = 8;
      else if (topShare > 0.35) concentrationScore = 14;
    }

    const consistencyScore = Math.min(20, count * 2);
    const overallScore = Math.min(
      100,
      Math.round(budgetScore + velocityScore + concentrationScore + consistencyScore)
    );

    let statusLabel = "Healthy pacing";
    let statusColor = "var(--success)";
    let statusBadgeClass = "badge-optimal";

    if (overallScore < 50) {
      statusLabel = "High burn risk";
      statusColor = "var(--danger)";
      statusBadgeClass = "badge-risk";
    } else if (overallScore < 75) {
      statusLabel = "Watch spending pace";
      statusColor = "var(--warning)";
      statusBadgeClass = "badge-moderate";
    }

    return {
      totalSpent,
      effectiveBudget,
      dailyAvg,
      safeDailyLimit,
      topCategory,
      overallScore,
      statusLabel,
      statusColor,
      statusBadgeClass,
      sortedCats,
    };
  }, [expenses, budget, month]);

  const simulation = useMemo(() => {
    const income = Number(monthlyIncome) || 0;
    const currentSpend = metrics.totalSpent || income * 0.75;
    const topCatSpend = metrics.topCategory[1] || currentSpend * 0.3;

    const monthlyCutbackSavings = topCatSpend * (cutbackPercent / 100);
    const targetMonthlySavings = income * (targetSavingsRate / 100);
    const totalPotentialMonthlySavings = targetMonthlySavings + monthlyCutbackSavings;

    const r = investmentReturn / 100 / 12;
    const projected1Yr =
      r > 0
        ? totalPotentialMonthlySavings * ((Math.pow(1 + r, 12) - 1) / r)
        : totalPotentialMonthlySavings * 12;

    const projected5Yr =
      r > 0
        ? totalPotentialMonthlySavings * ((Math.pow(1 + r, 60) - 1) / r)
        : totalPotentialMonthlySavings * 60;

    return {
      monthlyCutbackSavings,
      targetMonthlySavings,
      totalPotentialMonthlySavings,
      projected1Yr: Math.round(projected1Yr),
      projected5Yr: Math.round(projected5Yr),
    };
  }, [monthlyIncome, targetSavingsRate, investmentReturn, cutbackPercent, metrics]);

  const tabs = [
    { id: "score", label: "Health Score", icon: Award },
    { id: "simulator", label: "Simulator", icon: Calculator },
    { id: "runway", label: "Daily Cap", icon: Compass },
    { id: "leaks", label: "Category Share", icon: PieChartIcon },
  ];

  return (
    <section className="money-analyzer-container" aria-label="Spending health and savings simulator">
      <div className="money-analyzer-header">
        <div>
          <h3 style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: "20px", fontWeight: 700 }}>
            Spending Health &amp; Projections
          </h3>
          <p style={{ margin: "4px 0 0 0", color: "var(--text-muted)", fontSize: "13px" }}>
            Live pacing score, daily safe spend cap, and 5-year compounding estimates.
          </p>
        </div>

        <div className="money-analyzer-tabs" role="tablist" aria-label="Analysis views">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`money-analyzer-tab-btn ${isActive ? "active" : ""}`}
              >
                <Icon size={15} aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {!isExpensesLoaded ? (
        <div className="money-analyzer-score-grid">
          <Skeleton style={{ height: "210px", borderRadius: "var(--radius-md)" }} />
          <div className="money-analyzer-score-cards">
            <Skeleton style={{ height: "110px" }} />
            <Skeleton style={{ height: "110px" }} />
            <Skeleton style={{ height: "110px" }} />
          </div>
        </div>
      ) : (
        <AnimatePresence mode="wait">
          {activeTab === "score" && (
            <motion.div
              key="score"
              role="tabpanel"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="money-analyzer-score-grid"
            >
              <div
                style={{
                  background: "var(--bg-input)",
                  borderRadius: "var(--radius-md)",
                  padding: "24px",
                  border: "1px solid var(--border)",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  textAlign: "center",
                }}
              >
                <div style={{ position: "relative", width: "144px", height: "144px" }}>
                  <svg width="144" height="144" viewBox="0 0 120 120" aria-hidden="true">
                    <circle cx="60" cy="60" r="50" fill="none" stroke="var(--bg-subtle)" strokeWidth="10" />
                    <circle
                      cx="60"
                      cy="60"
                      r="50"
                      fill="none"
                      stroke={metrics.statusColor}
                      strokeWidth="10"
                      strokeDasharray="314"
                      strokeDashoffset={314 - (314 * metrics.overallScore) / 100}
                      strokeLinecap="round"
                      transform="rotate(-90 60 60)"
                      style={{ transition: "stroke-dashoffset 0.8s cubic-bezier(0.22, 1, 0.36, 1)" }}
                    />
                  </svg>
                  <div
                    style={{
                      position: "absolute",
                      inset: 0,
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <span className="font-mono-num" style={{ fontSize: "32px", fontWeight: 700, color: "var(--text-main)" }}>
                      {metrics.overallScore}
                    </span>
                    <span style={{ fontSize: "10px", fontWeight: 700, color: "var(--text-muted)", letterSpacing: "0.08em" }}>
                      OF 100
                    </span>
                  </div>
                </div>

                <div
                  className={metrics.statusBadgeClass}
                  style={{
                    marginTop: "14px",
                    padding: "5px 12px",
                    borderRadius: "999px",
                    fontWeight: 700,
                    fontSize: "12px",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <ShieldCheck size={14} aria-hidden="true" />
                  <span>{metrics.statusLabel}</span>
                </div>
              </div>

              <div className="money-analyzer-score-cards">
                <div style={{ background: "var(--bg-input)", padding: "16px", borderRadius: "var(--radius-md)", border: "1px solid var(--border)" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "var(--primary)", marginBottom: "8px" }}>
                    <Wallet size={16} aria-hidden="true" />
                    <span className="card-label" style={{ margin: 0 }}>Budget compliance</span>
                  </div>
                  <div className="font-mono-num" style={{ fontSize: "18px", fontWeight: 700, color: "var(--text-main)" }}>
                    {metrics.effectiveBudget > 0
                      ? `${Math.round((metrics.totalSpent / metrics.effectiveBudget) * 100)}%`
                      : "0%"}{" "}
                    used
                  </div>
                  <p style={{ margin: "4px 0 0 0", fontSize: "12px", color: "var(--text-muted)" }}>
                    {metrics.totalSpent <= metrics.effectiveBudget
                      ? "Within your target ceiling."
                      : "Above your target ceiling."}
                  </p>
                </div>

                <div style={{ background: "var(--bg-input)", padding: "16px", borderRadius: "var(--radius-md)", border: "1px solid var(--border)" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "var(--success)", marginBottom: "8px" }}>
                    <TrendingUp size={16} aria-hidden="true" />
                    <span className="card-label" style={{ margin: 0 }}>Daily burn rate</span>
                  </div>
                  <div className="font-mono-num" style={{ fontSize: "18px", fontWeight: 700, color: "var(--text-main)" }}>
                    {currency}{metrics.dailyAvg.toFixed(0)} <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>/ day</span>
                  </div>
                  <p style={{ margin: "4px 0 0 0", fontSize: "12px", color: "var(--text-muted)" }}>
                    Target ceiling: {currency}{metrics.safeDailyLimit.toFixed(0)}/day
                  </p>
                </div>

                <div style={{ background: "var(--bg-input)", padding: "16px", borderRadius: "var(--radius-md)", border: "1px solid var(--border)" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "var(--accent-text)", marginBottom: "8px" }}>
                    <Layers size={16} aria-hidden="true" />
                    <span className="card-label" style={{ margin: 0 }}>Top category share</span>
                  </div>
                  <div style={{ fontSize: "18px", fontWeight: 700, color: "var(--text-main)" }}>
                    {metrics.topCategory[0]}{" "}
                    <span className="font-mono-num" style={{ fontSize: "14px", color: "var(--text-muted)" }}>
                      ({metrics.totalSpent > 0 ? Math.round((metrics.topCategory[1] / metrics.totalSpent) * 100) : 0}%)
                    </span>
                  </div>
                  <p style={{ margin: "4px 0 0 0", fontSize: "12px", color: "var(--text-muted)" }}>
                    Spread across {metrics.sortedCats.length} active categories.
                  </p>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === "simulator" && (
            <motion.div
              key="simulator"
              role="tabpanel"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="money-analyzer-sim-grid"
            >
              <div style={{ background: "var(--bg-input)", padding: "20px", borderRadius: "var(--radius-md)", border: "1px solid var(--border)" }}>
                <h4 style={{ margin: "0 0 16px 0", fontSize: "15px", fontWeight: 700, display: "flex", alignItems: "center", gap: "8px" }}>
                  <Sliders size={16} color="var(--primary)" aria-hidden="true" />
                  <span>Savings assumptions</span>
                </h4>

                <div style={{ marginBottom: "16px" }}>
                  <label htmlFor="sim-income" style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", fontWeight: 600, marginBottom: "6px" }}>
                    <span>Monthly income benchmark</span>
                    <span className="font-mono-num" style={{ color: "var(--primary)", fontWeight: 700 }}>
                      {currency}{Number(monthlyIncome).toLocaleString()}
                    </span>
                  </label>
                  <input
                    id="sim-income"
                    type="range"
                    min="10000"
                    max="500000"
                    step="5000"
                    value={monthlyIncome}
                    onChange={(e) => setMonthlyIncome(e.target.value)}
                    style={{ width: "100%", accentColor: "var(--primary)", minHeight: "28px", padding: 0, border: "none", background: "transparent" }}
                  />
                </div>

                <div style={{ marginBottom: "16px" }}>
                  <label htmlFor="sim-rate" style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", fontWeight: 600, marginBottom: "6px" }}>
                    <span>Target savings rate</span>
                    <span className="font-mono-num" style={{ color: "var(--success)", fontWeight: 700 }}>{targetSavingsRate}%</span>
                  </label>
                  <input
                    id="sim-rate"
                    type="range"
                    min="5"
                    max="60"
                    step="5"
                    value={targetSavingsRate}
                    onChange={(e) => setTargetSavingsRate(e.target.value)}
                    style={{ width: "100%", accentColor: "var(--success)", minHeight: "28px", padding: 0, border: "none", background: "transparent" }}
                  />
                </div>

                <div style={{ marginBottom: "16px" }}>
                  <label htmlFor="sim-return" style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", fontWeight: 600, marginBottom: "6px" }}>
                    <span>Expected annual return</span>
                    <span className="font-mono-num" style={{ color: "var(--info)", fontWeight: 700 }}>{investmentReturn}%</span>
                  </label>
                  <input
                    id="sim-return"
                    type="range"
                    min="2"
                    max="20"
                    step="1"
                    value={investmentReturn}
                    onChange={(e) => setInvestmentReturn(e.target.value)}
                    style={{ width: "100%", accentColor: "var(--info)", minHeight: "28px", padding: 0, border: "none", background: "transparent" }}
                  />
                </div>

                <div>
                  <label htmlFor="sim-cutback" style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", fontWeight: 600, marginBottom: "6px" }}>
                    <span>Trim {metrics.topCategory[0]} spending</span>
                    <span className="font-mono-num" style={{ color: "var(--accent-text)", fontWeight: 700 }}>{cutbackPercent}%</span>
                  </label>
                  <input
                    id="sim-cutback"
                    type="range"
                    min="0"
                    max="50"
                    step="5"
                    value={cutbackPercent}
                    onChange={(e) => setCutbackPercent(e.target.value)}
                    style={{ width: "100%", accentColor: "var(--accent)", minHeight: "28px", padding: 0, border: "none", background: "transparent" }}
                  />
                </div>
              </div>

              <div
                style={{
                  background: "var(--bg-subtle)",
                  padding: "20px",
                  borderRadius: "var(--radius-md)",
                  border: "1px solid var(--border-strong)",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                }}
              >
                <div>
                  <div className="card-label">Projected monthly savings</div>
                  <div className="font-mono-num" style={{ fontSize: "clamp(26px, 4vw, 34px)", fontWeight: 700, color: "var(--primary)" }}>
                    {currency}{simulation.totalPotentialMonthlySavings.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                    <span style={{ fontSize: "13px", color: "var(--text-muted)", fontWeight: 500 }}> / mo</span>
                  </div>
                  <p style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: "6px" }}>
                    {currency}{simulation.targetMonthlySavings.toFixed(0)} baseline savings + {currency}{simulation.monthlyCutbackSavings.toFixed(0)} from category trim.
                  </p>
                </div>

                <div className="money-analyzer-proj-boxes" style={{ marginTop: "16px" }}>
                  <div style={{ background: "var(--bg-card)", padding: "14px", borderRadius: "var(--radius-sm)", border: "1px solid var(--border)" }}>
                    <div className="card-label" style={{ color: "var(--success)", marginBottom: "4px" }}>1-year total</div>
                    <div className="font-mono-num" style={{ fontSize: "18px", fontWeight: 700, color: "var(--text-main)" }}>
                      {currency}{simulation.projected1Yr.toLocaleString()}
                    </div>
                  </div>

                  <div style={{ background: "var(--bg-card)", padding: "14px", borderRadius: "var(--radius-sm)", border: "1px solid var(--border)" }}>
                    <div className="card-label" style={{ color: "var(--primary)", marginBottom: "4px" }}>5-year compounded</div>
                    <div className="font-mono-num" style={{ fontSize: "18px", fontWeight: 700, color: "var(--text-main)" }}>
                      {currency}{simulation.projected5Yr.toLocaleString()}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === "runway" && (
            <motion.div
              key="runway"
              role="tabpanel"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="money-analyzer-runway-grid"
            >
              <div style={{ background: "var(--bg-input)", padding: "20px", borderRadius: "var(--radius-md)", border: "1px solid var(--border)" }}>
                <div className="card-label">Safe daily spend cap</div>
                <div className="font-mono-num" style={{ fontSize: "24px", fontWeight: 700, color: "var(--text-main)", marginBottom: "6px" }}>
                  {currency}{metrics.safeDailyLimit.toFixed(2)}
                </div>
                <p style={{ fontSize: "13px", color: "var(--text-muted)", margin: 0 }}>
                  Average daily allowance to stay within your {currency}{metrics.effectiveBudget.toLocaleString()} budget.
                </p>
              </div>

              <div style={{ background: "var(--bg-input)", padding: "20px", borderRadius: "var(--radius-md)", border: "1px solid var(--border)" }}>
                <div className="card-label">Remaining room</div>
                <div
                  className="font-mono-num"
                  style={{
                    fontSize: "24px",
                    fontWeight: 700,
                    color: metrics.effectiveBudget - metrics.totalSpent >= 0 ? "var(--success)" : "var(--danger)",
                    marginBottom: "6px",
                  }}
                >
                  {currency}{(metrics.effectiveBudget - metrics.totalSpent).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </div>
                <p style={{ fontSize: "13px", color: "var(--text-muted)", margin: 0 }}>
                  {metrics.effectiveBudget - metrics.totalSpent >= 0
                    ? "Remaining headroom before reaching your target cap."
                    : "Exceeded target cap for this period."}
                </p>
              </div>
            </motion.div>
          )}

          {activeTab === "leaks" && (
            <motion.div
              key="leaks"
              role="tabpanel"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
            >
              {metrics.sortedCats.length === 0 ? (
                <EmptyState
                  type="reports"
                  title="No category breakdown yet"
                  subtitle="Log expenses to see which categories take the largest share of your spending."
                />
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  {metrics.sortedCats.map(([catName, amt], idx) => {
                    const share = metrics.totalSpent > 0 ? (amt / metrics.totalSpent) * 100 : 0;
                    return (
                      <div key={catName} className="money-analyzer-leak-item">
                        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                          <div
                            className="font-mono-num"
                            style={{
                              width: "34px",
                              height: "34px",
                              borderRadius: "var(--radius-sm)",
                              background: "var(--primary-soft)",
                              color: "var(--primary)",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontWeight: 700,
                              fontSize: "13px",
                            }}
                          >
                            #{idx + 1}
                          </div>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: "14px" }}>{catName}</div>
                            <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                              {share.toFixed(1)}% of total spend
                            </div>
                          </div>
                        </div>
                        <div style={{ textAlign: "right" }}>
                          <div className="font-mono-num" style={{ fontSize: "15px", fontWeight: 700, color: "var(--text-main)" }}>
                            {currency}{amt.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </div>
                          {share > 30 && (
                            <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--warning)" }}>
                              High concentration
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </section>
  );
}
