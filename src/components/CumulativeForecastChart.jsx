import React from "react";
import { motion } from "framer-motion";
import {
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  CartesianGrid,
} from "recharts";
import { Activity } from "lucide-react";
import EmptyState from "./EmptyState";
import Skeleton from "./Skeleton";
import { DURATION, EASE } from "../utils/motionPresets";

function ForecastTooltip({ active, payload, label, currency }) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  return (
    <div className="forecast-tooltip">
      <div className="forecast-tooltip-date">{row.displayDate || label}</div>
      <div className="forecast-tooltip-rows font-mono-num">
        {row.actual !== null && row.actual !== undefined && (
          <div className="forecast-tooltip-row">
            <span className="forecast-dot" style={{ background: "var(--primary)" }} />
            <span>Actual MTD</span>
            <strong>
              {currency}
              {Number(row.actual).toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </strong>
          </div>
        )}
        {row.forecast !== null && row.forecast !== undefined && (
          <div className="forecast-tooltip-row">
            <span className="forecast-dot" style={{ background: "var(--accent)" }} />
            <span>AI Forecast</span>
            <strong>
              {currency}
              {Number(row.forecast).toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </strong>
          </div>
        )}
        {row.movingAvg7d !== undefined && (
          <div className="forecast-tooltip-row">
            <span className="forecast-dot" style={{ background: "var(--info)" }} />
            <span>7d Daily Avg</span>
            <strong>
              {currency}
              {Number(row.movingAvg7d).toLocaleString(undefined, { maximumFractionDigits: 0 })}/d
            </strong>
          </div>
        )}
        {row.budgetCeiling && (
          <div className="forecast-tooltip-row forecast-tooltip-divider">
            <span>Budget Cap</span>
            <strong>
              {currency}
              {Number(row.budgetCeiling).toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </strong>
          </div>
        )}
      </div>
    </div>
  );
}

export default function CumulativeForecastChart({
  data = [],
  isLoaded = true,
  effectiveBudget = 0,
  currency = "₹",
  periodLabel = "",
  isMonthly = true,
}) {
  return (
    <section className="card card-static forecast-chart-card" aria-label="Cumulative Burn vs AI Forecast">
      <div className="forecast-chart-header">
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <Activity size={17} color="var(--primary)" aria-hidden="true" />
            <h3 style={{ margin: 0, fontSize: "17px", fontWeight: 700 }}>
              {isMonthly ? "Cumulative Burn vs. AI Forecast" : `Cumulative Spend · ${periodLabel}`}
            </h3>
          </div>
          <p style={{ margin: "3px 0 0 0", fontSize: "12.5px", color: "var(--text-muted)" }}>
            {isMonthly
              ? "Actual trajectory, blended 7-day AI projection, and budget ceiling."
              : "Cumulative expenditure curve for the selected timeframe."}
          </p>
        </div>

        <div className="forecast-legend">
          <span className="forecast-legend-item">
            <span className="forecast-legend-swatch" style={{ background: "var(--primary)" }} />
            Actual
          </span>
          {isMonthly && (
            <span className="forecast-legend-item">
              <span className="forecast-legend-swatch forecast-legend-dashed" />
              AI Forecast
            </span>
          )}
          {effectiveBudget > 0 && (
            <span className="forecast-legend-item">
              <span className="forecast-legend-swatch forecast-legend-cap" />
              Cap
            </span>
          )}
        </div>
      </div>

      {!isLoaded ? (
        <Skeleton style={{ width: "100%", height: "300px" }} />
      ) : data.length === 0 ? (
        <EmptyState
          type="dashboard"
          title="No telemetry yet"
          subtitle="Record expenses in this period to plot burn velocity and AI forecasts."
          hideAction
        />
      ) : (
        <motion.div
          key={periodLabel}
          className="chart-container"
          style={{ height: "300px" }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: DURATION.normal, ease: EASE.out }}
        >
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data} margin={{ top: 12, right: 14, left: 4, bottom: 4 }}>
              <defs>
                <linearGradient id="actualBurnFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.18} />
                  <stop offset="95%" stopColor="var(--primary)" stopOpacity={0.01} />
                </linearGradient>
              </defs>

              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" opacity={0.65} />

              <XAxis
                dataKey="displayDate"
                axisLine={false}
                tickLine={false}
                minTickGap={24}
                tick={{ fill: "var(--text-muted)", fontSize: 11.5 }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                width={56}
                tick={{ fill: "var(--text-muted)", fontSize: 11.5, fontFamily: "var(--font-mono)" }}
                tickFormatter={(val) =>
                  val >= 1000 ? `${currency}${(val / 1000).toFixed(val % 1000 === 0 ? 0 : 1)}k` : `${currency}${val}`
                }
              />

              <Tooltip content={<ForecastTooltip currency={currency} />} />

              {effectiveBudget > 0 && (
                <ReferenceLine
                  y={effectiveBudget}
                  stroke="var(--danger)"
                  strokeDasharray="4 4"
                  strokeWidth={1.5}
                />
              )}

              <Area
                type="monotone"
                dataKey="confidenceBand"
                stroke="none"
                fill="var(--accent)"
                fillOpacity={0.09}
                connectNulls={false}
                isAnimationActive={false}
              />

              <Area
                type="monotone"
                dataKey="actual"
                stroke="var(--primary)"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#actualBurnFill)"
                connectNulls={false}
                animationDuration={650}
                animationEasing="ease-out"
              />

              <Line
                type="monotone"
                dataKey="forecast"
                stroke="var(--accent)"
                strokeWidth={2}
                strokeDasharray="5 4"
                dot={false}
                connectNulls={false}
                animationDuration={750}
                animationEasing="ease-out"
              />
            </ComposedChart>
          </ResponsiveContainer>
        </motion.div>
      )}
    </section>
  );
}
