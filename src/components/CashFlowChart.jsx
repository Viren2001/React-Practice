import { useMemo } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import EmptyState from "./EmptyState";
import { ForecastChartSkeleton } from "./Skeleton";
import { lastMonthOfPeriod, monthlyCashFlow } from "../utils/cashFlow";

const compactNumber = (value) =>
  Math.abs(value) >= 1000 ? `${(value / 1000).toLocaleString(undefined, { maximumFractionDigits: 1 })}k` : String(value);

/** Six months of income against spending, ending with the selected period. */
export default function CashFlowChart({ expenses = [], incomes = [], period = "All", currency = "₹", isLoaded = true, isMobile = false }) {
  const data = useMemo(
    () => monthlyCashFlow(expenses, incomes, lastMonthOfPeriod(period), isMobile ? 4 : 6),
    [expenses, incomes, period, isMobile]
  );
  const hasData = data.some((row) => row.income > 0 || row.spent > 0);
  const hasIncome = incomes.length > 0;

  return (
    <div className="card chart-main-card card-static">
      <h3 className="card-title">Income vs spending</h3>
      {!isLoaded ? (
        <ForecastChartSkeleton style={{ height: "300px" }} />
      ) : hasData ? (
        <>
          {!hasIncome && (
            <p className="cashflow-hint" style={{ marginTop: 0 }}>
              No income recorded yet. Add it on the Transactions page to compare it with your spending.
            </p>
          )}
          <div className="chart-container content-reveal" style={{ height: "300px" }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} margin={{ top: 10, right: 8, left: 0, bottom: 0 }} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: "var(--text-muted)", fontSize: 12 }} />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  width={52}
                  tickFormatter={(val) => `${currency}${compactNumber(val)}`}
                  tick={{ fill: "var(--text-muted)", fontSize: 12 }}
                />
                <Tooltip
                  cursor={{ fill: "var(--bg-subtle)" }}
                  formatter={(value, name) => [
                    `${currency}${Number(value).toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
                    name,
                  ]}
                  contentStyle={{
                    backgroundColor: "var(--bg-card)",
                    border: "1px solid var(--border-strong)",
                    borderRadius: "10px",
                    color: "var(--text-main)",
                    boxShadow: "var(--shadow-md)",
                    fontWeight: 600,
                  }}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
                <Bar dataKey="income" name="Income" fill="var(--success)" radius={[6, 6, 0, 0]} maxBarSize={36} />
                <Bar dataKey="spent" name="Spent" fill="var(--danger)" radius={[6, 6, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </>
      ) : (
        <EmptyState
          type="reports"
          title="Nothing to compare yet"
          subtitle="Log spending and income to see how they compare month by month."
          hideAction
        />
      )}
    </div>
  );
}
