import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Minus, TrendingDown, TrendingUp } from "lucide-react";
import AnimatedCounter from "./AnimatedCounter";
import Skeleton from "./Skeleton";
import VaultDial from "./VaultDial";
import { buildDialSlots } from "../utils/dialSlots";

const MAX_DAY_ENTRIES = 4;

function DeltaPill({ value }) {
  if (value === null || value === undefined || Number.isNaN(value)) return null;
  const rounded = Math.abs(value) < 0.05 ? 0 : value;
  const Icon = rounded > 0 ? TrendingUp : rounded < 0 ? TrendingDown : Minus;
  return (
    <span className="vh-tag font-mono-num">
      <Icon size={12} aria-hidden="true" />
      {rounded > 0 ? "+" : ""}
      {rounded.toFixed(1)}%
    </span>
  );
}

const money = (currency, value, digits = 2) =>
  `${currency}${Number(value).toLocaleString(undefined, { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;

const unitFor = (month) => (month === "All" || !month.includes("-") ? "month" : month.includes("Q") ? "week" : "day");

/** The opening panel of the Overview: the period's figure, the dial, and four supporting numbers. */
export default function VaultHero({
  title,
  controls,
  expenses,
  month,
  periodLabel,
  isLoaded,
  currency = "₹",
  intel,
  effectiveBudget = 0,
  onEditBudget,
}) {
  const navigate = useNavigate();
  // Remembering the period with the stop means a new period always starts unselected.
  const [stop, setStop] = useState({ month, index: null });
  const selected = stop.month === month ? stop.index : null;
  const slots = useMemo(() => buildDialSlots(month, expenses), [month, expenses]);
  const active = selected === null ? null : slots[selected];
  const unit = unitFor(month);
  const busiest = slots.reduce((best, slot) => (slot.total > (best?.total ?? 0) ? slot : best), null);

  const {
    periodTotal = 0,
    spendDeltaPct = null,
    dailyBurnRate = 0,
    burnDeltaPct = null,
    projectedEom = 0,
    eomVarianceVsBudget = null,
    safeToSpendDaily = null,
    safeToSpendStatus = "neutral",
    healthScore = 0,
    isCurrentCalendarMonth = false,
  } = intel || {};

  const usedPct = effectiveBudget > 0 ? (periodTotal / effectiveBudget) * 100 : null;
  const figure = active ? active.total : periodTotal;

  const metrics = [
    {
      label: "Average per day",
      value: money(currency, dailyBurnRate, 0),
      tag: <DeltaPill value={burnDeltaPct} />,
      note: "Against last period",
    },
    {
      label: isCurrentCalendarMonth ? "Month-end estimate" : "Period total",
      value: money(currency, projectedEom, 0),
      tag: <DeltaPill value={eomVarianceVsBudget} />,
      note: eomVarianceVsBudget !== null ? "Against your budget" : isCurrentCalendarMonth ? "If you keep this pace" : "This period is over",
    },
    {
      label: isCurrentCalendarMonth ? "Safe to spend per day" : "Left in budget",
      value:
        safeToSpendDaily === null
          ? "Not set"
          : `${safeToSpendDaily < 0 ? "-" : ""}${money(currency, Math.abs(safeToSpendDaily), 0)}`,
      tag:
        safeToSpendDaily === null ? null : (
          <span className="vh-tag">
            {safeToSpendStatus === "exceeded" ? "Over" : safeToSpendStatus === "caution" ? "Tight" : "Healthy"}
          </span>
        ),
      note:
        safeToSpendDaily === null
          ? "Set a budget to see this"
          : safeToSpendDaily < 0
            ? "You are past your budget"
            : "Until the period ends",
    },
    {
      label: "Money health",
      value: healthScore === 0 ? "No data" : `${Math.round(healthScore)}/100`,
      tag:
        healthScore === 0 ? null : (
          <span className="vh-tag">{healthScore >= 80 ? "Strong" : healthScore >= 60 ? "Fair" : "At risk"}</span>
        ),
      note: "Budget and steady spending",
    },
  ];

  return (
    <section className="vh" aria-label="This period at a glance">
      <div className="vh-main">
        <div className="vh-head">
          <h1 className="page-title">
            {title.map((line) => (
              <span className="page-title-line" key={line}>
                <span>{line}</span>
              </span>
            ))}
          </h1>
          <div className="vh-controls">{controls}</div>
        </div>

        <div className="vh-figure">
          <div className="vh-label">
            <span>{active ? active.label : isCurrentCalendarMonth ? "Spent so far" : `Spent in ${periodLabel}`}</span>
            {!active && isLoaded && <DeltaPill value={spendDeltaPct} />}
          </div>
          <div className="vh-amount font-mono-num" style={{ "--chars": money(currency, figure).length }}>
            {!isLoaded ? (
              <Skeleton variant="text" width="70%" height="0.8em" />
            ) : active ? (
              money(currency, figure)
            ) : (
              <>
                {currency}
                <AnimatedCounter value={figure} fractionDigits={2} />
              </>
            )}
          </div>
          <div className="vh-meta">
            <span className="font-mono-num">
              {active
                ? `${active.entries.length} ${active.entries.length === 1 ? "entry" : "entries"}`
                : usedPct !== null
                  ? `${Math.round(usedPct)}% of ${currency}${effectiveBudget.toLocaleString()} budget`
                  : "No budget set yet"}
            </span>
            {!active && (
              <button type="button" className="vh-link" onClick={onEditBudget}>
                {usedPct !== null ? "Change budget" : "Set a budget"}
              </button>
            )}
          </div>
        </div>

        <div className="vh-dial">
          <VaultDial
            key={month}
            slots={slots}
            selected={selected}
            onSelect={(index) => setStop({ month, index })}
            usedPct={isLoaded ? usedPct : null}
            currency={currency}
            unit={unit}
            restLabel={`Whole period, ${money(currency, periodTotal)} spent`}
          />
        </div>

        <div className="vh-detail" aria-live="polite">
          {active ? (
            active.entries.length > 0 ? (
              <>
                <ul className="vh-entries" key={active.key}>
                  {active.entries.slice(0, MAX_DAY_ENTRIES).map((entry) => (
                    <li key={entry.id}>
                      <span>{entry.name}</span>
                      <i aria-hidden="true" />
                      <b className="font-mono-num">{money(currency, entry.amount)}</b>
                    </li>
                  ))}
                </ul>
                <button type="button" className="vh-link" onClick={() => navigate("/expenses")}>
                  {active.entries.length > MAX_DAY_ENTRIES
                    ? `${active.entries.length - MAX_DAY_ENTRIES} more in the ledger`
                    : "Open the ledger"}
                  <ArrowRight size={14} aria-hidden="true" />
                </button>
              </>
            ) : (
              <p className="vh-hint">{active.isFuture ? "Still to come." : unit === "day" ? "Nothing spent on this day." : `Nothing spent in this ${unit}.`}</p>
            )
          ) : (
            <p className="vh-hint">
              {busiest
                ? `Your biggest ${unit} was ${busiest.label}, at ${money(currency, busiest.total)}. Turn the dial to open any ${unit}.`
                : `Each stop on the dial is one ${unit}. It fills in as you add entries.`}
            </p>
          )}
        </div>
      </div>

      <dl className="vh-metrics">
        {metrics.map((metric) => (
          <div key={metric.label}>
            <dt>{metric.label}</dt>
            <dd className="font-mono-num" style={{ "--chars": metric.value.length }}>
              {isLoaded ? metric.value : <Skeleton variant="text" width="60%" height="0.8em" />}
            </dd>
            <dd className="vh-note">
              {isLoaded && metric.tag}
              <span>{metric.note}</span>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
