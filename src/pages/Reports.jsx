import React, { useState, useEffect } from "react";
import MonthSelector from "../components/MonthSelector";
import PageHeader from "../components/PageHeader";
import MoneyAnalyzer from "../components/MoneyAnalyzer";
import CashFlowChart from "../components/CashFlowChart";
import EmptyState from "../components/EmptyState";
import Skeleton, {
  ForecastChartSkeleton,
  DonutChartSkeleton,
  RadarChartSkeleton,
} from "../components/Skeleton";
import { getLocalMonth, isDateInPeriod, parseLocalDate } from "../utils/dateUtils";
import { AlertTriangle, RefreshCw } from "lucide-react";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area,
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";

const CHART_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "var(--chart-6)",
  "var(--chart-7)",
  "var(--chart-8)",
];

function Reports({
  expenses = [],
  incomes = [],
  isExpensesLoaded = true,
  syncError = "",
  retrySync,
  month: propMonth,
  currency = "₹",
  budget = 0,
}) {
  const [month, setMonth] = useState(propMonth || getLocalMonth());
  const [prevPropMonth, setPrevPropMonth] = useState(propMonth);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  if (propMonth && propMonth !== prevPropMonth) {
    setPrevPropMonth(propMonth);
    setMonth(propMonth);
  }

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const periodExpenses = expenses.filter((exp) => isDateInPeriod(exp.date, month));
  const periodTotal = periodExpenses.reduce((sum, exp) => sum + Number(exp.amount), 0);
  const total = expenses.reduce((sum, exp) => sum + Number(exp.amount), 0);

  let effectiveBudget = budget;
  if (month && month !== "All") {
    const parts = month.split("-");
    if (parts.length === 1) effectiveBudget = budget * 12;
    else if (parts[1].startsWith("Q")) effectiveBudget = budget * 3;
  }

  const categoryTotals = periodExpenses.reduce((acc, e) => {
    const cat = e.category || "Other";
    acc[cat] = (acc[cat] || 0) + Number(e.amount);
    return acc;
  }, {});
  const pieData = Object.entries(categoryTotals)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  const dailyTotals = {};
  periodExpenses.forEach((exp) => {
    if (exp.date) {
      if (!dailyTotals[exp.date]) dailyTotals[exp.date] = 0;
      dailyTotals[exp.date] += Number(exp.amount);
    }
  });

  const timeData = Object.entries(dailyTotals)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, dayTotal]) => {
      const d = parseLocalDate(date);
      return {
        date: d.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
        fullDate: date,
        total: dayTotal,
      };
    });

  const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const weekdayTotals = {
    Monday: 0,
    Tuesday: 0,
    Wednesday: 0,
    Thursday: 0,
    Friday: 0,
    Saturday: 0,
    Sunday: 0,
  };

  periodExpenses.forEach((exp) => {
    if (exp.date) {
      const [y, m, d] = exp.date.split("-");
      const dateObj = new Date(y, m - 1, d);
      const dayName = weekdays[dateObj.getDay()];
      if (weekdayTotals[dayName] !== undefined) {
        weekdayTotals[dayName] += Number(exp.amount);
      }
    }
  });

  const radarData = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map(
    (day) => ({
      subject: day.slice(0, 3),
      amount: weekdayTotals[day],
    })
  );

  return (
    <div className="page-container">
      <PageHeader
        eyebrow="Analytics"
        title="Reports & habits"
        subtitle="Daily spend trajectory, category distribution, and weekday spending patterns."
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

      {/* Summary Row */}
      <div className="stats-grid">
        <div className="card card-static" style={{ zIndex: 50 }}>
          <MonthSelector
            label="Analysis period"
            value={month}
            onChange={(val) => setMonth(val)}
            options={[{ label: "Full History", value: "All" }]}
          />
        </div>

        <div className="card card-static" style={{ borderLeft: "4px solid var(--primary)" }}>
          <h3 className="card-label">Period volume</h3>
          {!isExpensesLoaded ? (
            <>
              <Skeleton variant="text" width="60%" height={34} style={{ marginBottom: "8px" }} />
              <Skeleton variant="text" width="48%" height={14} style={{ marginTop: "6px" }} />
            </>
          ) : (
            <div className="content-reveal">
              <p className="stats-value primary">
                {currency}
                {periodTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </p>
              <p className="card-subtext">Across {periodExpenses.length} transactions</p>
            </div>
          )}
        </div>

        <div className="card card-static" style={{ borderLeft: "4px solid var(--accent)" }}>
          <h3 className="card-label">Lifetime total</h3>
          {!isExpensesLoaded ? (
            <>
              <Skeleton variant="text" width="60%" height={34} style={{ marginBottom: "8px" }} />
              <Skeleton variant="text" width="52%" height={14} style={{ marginTop: "6px" }} />
            </>
          ) : (
            <div className="content-reveal">
              <p className="stats-value">
                {currency}
                {total.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </p>
              <p className="card-subtext">All recorded entries ({expenses.length})</p>
            </div>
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

      {/* Trend Chart */}
      <CashFlowChart
        expenses={expenses}
        incomes={incomes}
        period={month}
        currency={currency}
        isLoaded={isExpensesLoaded}
        isMobile={isMobile}
      />

      <div className="card chart-main-card card-static">
        <h3 className="card-title">Daily spending trend</h3>
        {!isExpensesLoaded ? (
          <ForecastChartSkeleton style={{ height: "320px" }} />
        ) : timeData.length > 0 ? (
          <div className="chart-container content-reveal" style={{ height: "320px" }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timeData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="var(--primary)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: "var(--text-muted)", fontSize: 12 }} />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(val) => `${currency}${val}`}
                  tick={{ fill: "var(--text-muted)", fontSize: 12 }}
                />
                <Tooltip
                  formatter={(value) => [
                    `${currency}${parseFloat(value).toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
                    "Spent",
                  ]}
                  contentStyle={{
                    backgroundColor: "var(--bg-card)",
                    border: "1px solid var(--border-strong)",
                    borderRadius: "10px",
                    color: "var(--text-main)",
                    boxShadow: "var(--shadow-md)",
                    fontWeight: 600,
                  }}
                  itemStyle={{ color: "var(--primary)", fontWeight: 700 }}
                />
                <Area
                  type="monotone"
                  dataKey="total"
                  stroke="var(--primary)"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#colorTotal)"
                  animationDuration={650}
                  animationEasing="ease-out"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <EmptyState
            type="reports"
            title="No trend data for this period"
            subtitle="Choose another month or log expenses to generate the spending timeline."
            hideAction
          />
        )}
      </div>

      <div className="charts-grid">
        <div className="card card-static">
          <h3 className="card-title">Category breakdown</h3>
          {!isExpensesLoaded ? (
            <DonutChartSkeleton />
          ) : pieData.length === 0 ? (
            <EmptyState
              type="reports"
              title="No category data"
              subtitle="Log transactions in this period to break down spending by category."
              hideAction
            />
          ) : (
            <div className="chart-container content-reveal" style={{ height: "300px" }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={62}
                    outerRadius={96}
                    paddingAngle={4}
                    dataKey="value"
                    stroke="none"
                    label={isMobile ? false : ({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    labelLine={isMobile ? false : { stroke: "var(--text-muted)", strokeWidth: 1 }}
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => [
                      `${currency}${parseFloat(value).toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
                      "Total",
                    ]}
                    contentStyle={{
                      backgroundColor: "var(--bg-card)",
                      border: "1px solid var(--border-strong)",
                      borderRadius: "10px",
                      color: "var(--text-main)",
                      boxShadow: "var(--shadow-md)",
                      fontWeight: 600,
                    }}
                    itemStyle={{ color: "var(--text-main)", fontWeight: 700 }}
                  />
                  <Legend iconType="circle" />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="card card-static">
          <h3 className="card-title">Weekday spending pattern</h3>
          {!isExpensesLoaded ? (
            <RadarChartSkeleton />
          ) : radarData.every((d) => d.amount === 0) ? (
            <EmptyState
              type="reports"
              title="No weekday pattern yet"
              subtitle="Spending by day of the week appears once entries exist for this period."
              hideAction
            />
          ) : (
            <div className="chart-container content-reveal" style={{ height: "300px" }}>
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                  <PolarGrid stroke="var(--border)" />
                  <PolarAngleAxis
                    dataKey="subject"
                    tick={{ fill: "var(--text-muted)", fontSize: 12, fontWeight: 700 }}
                  />
                  <PolarRadiusAxis angle={90} domain={[0, "auto"]} tick={false} axisLine={false} />
                  <Radar
                    name="Spend Volume"
                    dataKey="amount"
                    stroke="var(--accent)"
                    strokeWidth={2.5}
                    fill="var(--accent)"
                    fillOpacity={0.22}
                  />
                  <Tooltip
                    formatter={(value) => [
                      `${currency}${parseFloat(value).toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
                      "Total Spent",
                    ]}
                    contentStyle={{
                      backgroundColor: "var(--bg-card)",
                      border: "1px solid var(--border-strong)",
                      borderRadius: "10px",
                      color: "var(--text-main)",
                      boxShadow: "var(--shadow-md)",
                      fontWeight: 600,
                    }}
                    itemStyle={{ color: "var(--accent-text)", fontWeight: 700 }}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Reports;
