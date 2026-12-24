import React from "react";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import AnimatedCounter from "./AnimatedCounter";
import { TelemetryStripSkeleton } from "./Skeleton";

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
      label: isCurrentCalendarMonth ? "Spent so far" : "Spent this period",
      value: periodTotal,
      decimals: 2,
      prefix: currency,
      delta: <DeltaPill value={spendDeltaPct} />,
      sub:
        effectiveBudget > 0 ? (
          <button type="button" className="telemetry-inline-action" onClick={onEditBudget}>
            Change budget
          </button>
        ) : (
          <button type="button" className="telemetry-inline-action" onClick={onEditBudget}>
            Set a monthly budget
          </button>
        ),
      sparkline: recent12,
      sparkColor: "var(--primary)",
    },
    {
      key: "burn",
      label: "Average per day",
      value: dailyBurnRate,
      decimals: 2,
      prefix: currency,
      delta: <DeltaPill value={burnDeltaPct} />,
      sub: <span>Compared with last period</span>,
      sparkline: recent12.slice(-7),
      sparkColor: "var(--info)",
    },
    {
      key: "eom",
      label: isCurrentCalendarMonth ? "Month-end estimate" : "Period total",
      value: projectedEom,
      decimals: 0,
      prefix: currency,
      delta:
        eomVarianceVsBudget !== null ? (
          <DeltaPill value={eomVarianceVsBudget} />
        ) : (
          <span className="telemetry-delta telemetry-delta-neutral font-mono-num">
            {forecastConfidence}% sure
          </span>
        ),
      sub: (
        <span>
          {isCurrentCalendarMonth ? "If you keep this pace" : "This period is over"}
        </span>
      ),
      sparkline: null,
    },
    {
      key: "safe",
      label: isCurrentCalendarMonth ? "Safe to spend per day" : "Left in budget",
      value: safeToSpendDaily !== null ? Math.abs(safeToSpendDaily) : 0,
      decimals: 0,
      prefix: safeToSpendDaily !== null && safeToSpendDaily < 0 ? `-${currency}` : currency,
      isUnset: safeToSpendDaily === null,
      delta: (
        <span className={`telemetry-delta telemetry-delta-${safeToSpendStatus === "healthy" ? "positive" : safeToSpendStatus === "exceeded" ? "negative" : "neutral"}`}>
          {safeToSpendDaily === null
            ? "No budget"
            : safeToSpendStatus === "exceeded"
            ? "Over budget"
            : safeToSpendStatus === "caution"
            ? "Tight"
            : "Healthy"}
        </span>
      ),
      sub: (
        <span>
          {safeToSpendDaily === null
            ? "Set a budget to see this"
            : safeToSpendDaily < 0
            ? "You are past your budget"
            : "Until the period ends"}
        </span>
      ),
      sparkline: null,
    },
    {
      key: "health",
      label: "Money health",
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
      sub: <span>Budget and steady spending</span>,
      sparkline: null,
    },
  ];

  if (!isLoaded) {
    return (
      <TelemetryStripSkeleton
        labels={[
          { label: isCurrentCalendarMonth ? "Spent so far" : "Spent this period", hasSpark: true },
          { label: "Average per day", hasSpark: true },
          { label: isCurrentCalendarMonth ? "Month-end estimate" : "Period total", hasSpark: false },
          { label: isCurrentCalendarMonth ? "Safe to spend per day" : "Left in budget", hasSpark: false },
          { label: "Money health", hasSpark: false },
        ]}
      />
    );
  }

  const [hero, ...rest] = cards;
  const usedPct = effectiveBudget > 0 ? (periodTotal / effectiveBudget) * 100 : null;

  const renderValue = (card) =>
    card.isUnset ? (
      <span className="ev-pulse-unset">—</span>
    ) : (
      <>
        {card.prefix && <span className="telemetry-prefix">{card.prefix}</span>}
        <AnimatedCounter value={card.value} fractionDigits={card.decimals} />
        {card.suffix && <span className="telemetry-suffix">{card.suffix}</span>}
      </>
    );

  // Lets the CSS shrink long amounts so they stay inside their card.
  const valueLength = (card) => {
    if (card.isUnset) return { "--chars": 1 };
    const digits = Number(card.value || 0).toLocaleString(undefined, {
      minimumFractionDigits: card.decimals,
      maximumFractionDigits: card.decimals,
    });
    return { "--chars": `${card.prefix || ""}${digits}${card.suffix || ""}`.length };
  };

  return (
    <section className="ev-pulse content-reveal" aria-label="This period at a glance">
      <div className="ev-pulse-hero">
        <div className="ev-pulse-top">
          <span className="ev-pulse-label">{hero.label}</span>
          {hero.delta}
        </div>
        <div className="ev-pulse-value font-mono-num" style={valueLength(hero)}>{renderValue(hero)}</div>
        {hero.sparkline && <MicroSparkline data={hero.sparkline} color="currentColor" width={220} height={56} />}
        <div className="ev-pulse-budget">
          {usedPct !== null && (
            <div
              className={`ev-pulse-track${usedPct >= 100 ? " is-over" : ""}`}
              role="progressbar"
              aria-label="Share of budget used"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.min(100, Math.round(usedPct))}
            >
              <i style={{ transform: `scaleX(${Math.min(1, usedPct / 100)})` }} />
            </div>
          )}
          <div className="ev-pulse-meta">
            <span className="font-mono-num">
              {usedPct !== null
                ? `${Math.round(usedPct)}% of ${currency}${effectiveBudget.toLocaleString()} budget`
                : "No budget set yet"}
            </span>
            {hero.sub}
          </div>
        </div>
      </div>

      <div className="ev-pulse-grid">
        {rest.map((card) => (
          <div key={card.key} className="ev-pulse-cell">
            <div className="ev-pulse-top">
              <span className="ev-pulse-label">{card.label}</span>
              {card.delta}
            </div>
            <div className="ev-pulse-cell-value font-mono-num" style={valueLength(card)}>{renderValue(card)}</div>
            <div className="ev-pulse-sub">{card.sub}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
