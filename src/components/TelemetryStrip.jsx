import React from "react";
import { motion } from "framer-motion";
import { TrendingUp, TrendingDown, Minus, ShieldCheck, Activity, CalendarClock, Gauge } from "lucide-react";
import AnimatedCounter from "./AnimatedCounter";
import Skeleton from "./Skeleton";
import { staggerContainer, staggerItem } from "../utils/motionPresets";

/**
 * Crisp inline SVG micro-sparkline for KPI telemetry cards.
 */
export function MicroSparkline({ data = [], color = "var(--primary)", height = 24, width = 68 }) {
  if (!data || data.length < 2) {
    return <svg width={width} height={height} aria-hidden="true" />;
  }
  const max = Math.max(...data, 1);
  const min = Math.min(...data, 0);
  const range = max - min || 1;
  const pad = 2;

  const points = data
    .map((val, idx) => {
      const x = (idx / (data.length - 1)) * (width - pad * 2) + pad;
      const y = height - pad - ((val - min) / range) * (height - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true" className="telemetry-sparkline">
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
}

function DeltaPill({ value, invertPositive = false, suffix = "%" }) {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return <span className="telemetry-delta telemetry-delta-neutral">—</span>;
  }
  const rounded = Math.abs(value) < 0.05 ? 0 : value;
  const isUp = rounded > 0;
  const isDown = rounded < 0;

  // For spending metrics, going down is positive (green), going up is risk (copper/danger)
  let tone = "neutral";
  if (isUp) tone = invertPositive ? "positive" : "negative";
  else if (isDown) tone = invertPositive ? "negative" : "positive";

  const Icon = isUp ? TrendingUp : isDown ? TrendingDown : Minus;

  return (
    <span className={`telemetry-delta telemetry-delta-${tone} font-mono-num`}>
      <Icon size={11} aria-hidden="true" />
      <span>
        {rounded > 0 ? "+" : ""}
        {rounded.toFixed(1)}
        {suffix}
      </span>
    </span>
  );
}

export default function TelemetryStrip({
  isLoaded,
  currency = "₹",
  intel,
  effectiveBudget = 0,
  onEditBudget,
}) {
  const {
    periodTotal = 0,
    spendDeltaPct = null,
    dailyBurnRate = 0,
    burnDeltaPct = null,
    projectedEom = 0,
    forecastConfidence = 85,
    eomVarianceVsBudget = null,
    safeToSpendDaily = null,
    safeToSpendStatus = "neutral",
    healthScore = 0,
    recent12 = [],
    isCurrentCalendarMonth = false,
  } = intel || {};

  const cards = [
    {
      key: "mtd",
      label: isCurrentCalendarMonth ? "MTD Spend" : "Period Spend",
      value: periodTotal,
      decimals: 2,
      prefix: currency,
      delta: <DeltaPill value={spendDeltaPct} />,
      sub:
        effectiveBudget > 0 ? (
          <button type="button" className="telemetry-inline-action" onClick={onEditBudget}>
            Cap: {currency}
            {effectiveBudget.toLocaleString()}
          </button>
        ) : (
          <button type="button" className="telemetry-inline-action" onClick={onEditBudget}>
            + Set monthly cap
          </button>
        ),
      sparkline: recent12,
      sparkColor: "var(--primary)",
      icon: Activity,
    },
    {
      key: "burn",
      label: "Daily Burn Rate",
      value: dailyBurnRate,
      decimals: 2,
      prefix: currency,
      delta: <DeltaPill value={burnDeltaPct} />,
      sub: <span>vs. prior period avg</span>,
      sparkline: recent12.slice(-7),
      sparkColor: "var(--info)",
      icon: TrendingUp,
    },
    {
      key: "eom",
      label: isCurrentCalendarMonth ? "Projected EOM" : "Final Period Total",
      value: projectedEom,
      decimals: 0,
      prefix: currency,
      delta:
        eomVarianceVsBudget !== null ? (
          <DeltaPill value={eomVarianceVsBudget} />
        ) : (
          <span className="telemetry-delta telemetry-delta-neutral font-mono-num">
            {forecastConfidence}% conf.
          </span>
        ),
      sub: (
        <span>
          {isCurrentCalendarMonth ? `${forecastConfidence}% AI confidence` : "Closed period"}
        </span>
      ),
      sparkline: null,
      icon: CalendarClock,
    },
    {
      key: "safe",
      label: isCurrentCalendarMonth ? "Safe-to-Spend / Day" : "Budget Headroom",
      value: safeToSpendDaily !== null ? Math.abs(safeToSpendDaily) : 0,
      decimals: 0,
      prefix: safeToSpendDaily !== null && safeToSpendDaily < 0 ? `-${currency}` : currency,
      isUnset: safeToSpendDaily === null,
      delta: (
        <span className={`telemetry-delta telemetry-delta-${safeToSpendStatus === "healthy" ? "positive" : safeToSpendStatus === "exceeded" ? "negative" : "neutral"}`}>
          {safeToSpendDaily === null
            ? "No cap"
            : safeToSpendStatus === "exceeded"
            ? "Over cap"
            : safeToSpendStatus === "caution"
            ? "Tight"
            : "Healthy"}
        </span>
      ),
      sub: (
        <span>
          {safeToSpendDaily === null
            ? "Set a cap to track runway"
            : safeToSpendDaily < 0
            ? "Over target ceiling"
            : "Remaining daily allowance"}
        </span>
      ),
      sparkline: null,
      icon: ShieldCheck,
    },
    {
      key: "health",
      label: "Health Index",
      value: healthScore,
      decimals: 0,
      suffix: "/100",
      delta: (
        <span
          className={`telemetry-delta telemetry-delta-${
            healthScore >= 80 ? "positive" : healthScore >= 60 ? "neutral" : "negative"
          }`}
        >
          {healthScore === 0 ? "No data" : healthScore >= 80 ? "Strong" : healthScore >= 60 ? "Fair" : "At risk"}
        </span>
      ),
      sub: <span>Adherence &amp; stability</span>,
      sparkline: null,
      icon: Gauge,
    },
  ];

  return (
    <motion.section
      className="telemetry-strip"
      aria-label="Key financial telemetry"
      variants={staggerContainer}
      initial="initial"
      animate="animate"
    >
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <motion.div key={card.key} variants={staggerItem} className="telemetry-card">
            <div className="telemetry-card-top">
              <span className="telemetry-label">
                <Icon size={13} aria-hidden="true" />
                <span>{card.label}</span>
              </span>
              {card.delta}
            </div>

            {!isLoaded ? (
              <div style={{ marginTop: "10px" }}>
                <Skeleton style={{ width: "110px", height: "28px", marginBottom: "8px" }} />
                <Skeleton style={{ width: "80px", height: "13px" }} />
              </div>
            ) : (
              <>
                <div className="telemetry-value-row">
                  <div className="telemetry-value font-mono-num">
                    {card.isUnset ? (
                      <span style={{ color: "var(--text-muted)" }}>—</span>
                    ) : (
                      <>
                        {card.prefix && <span className="telemetry-prefix">{card.prefix}</span>}
                        <AnimatedCounter value={card.value} fractionDigits={card.decimals} />
                        {card.suffix && <span className="telemetry-suffix">{card.suffix}</span>}
                      </>
                    )}
                  </div>
                  {card.sparkline && <MicroSparkline data={card.sparkline} color={card.sparkColor} />}
                </div>
                <div className="telemetry-sub">{card.sub}</div>
              </>
            )}
          </motion.div>
        );
      })}
    </motion.section>
  );
}
