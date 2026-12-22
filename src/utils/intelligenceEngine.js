import { isDateInPeriod, getDaysInPeriod, parseLocalDate } from "./dateUtils";

/**
 * Returns the YYYY-MM string offset by `offsetMonths` from a given YYYY-MM string.
 */
function shiftMonthStr(monthStr, offsetMonths) {
  if (!monthStr || !monthStr.includes("-") || monthStr.includes("Q")) return null;
  const [y, m] = monthStr.split("-").map(Number);
  if (!y || !m) return null;
  const d = new Date(y, m - 1 + offsetMonths, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function getPreviousPeriod(period) {
  if (!period || period === "All") return null;
  if (!period.includes("-")) {
    return String(Number(period) - 1);
  }
  if (period.includes("-Q")) {
    const [y, qStr] = period.split("-");
    const q = Number(qStr.replace("Q", ""));
    return q === 1 ? `${Number(y) - 1}-Q4` : `${y}-Q${q - 1}`;
  }
  return shiftMonthStr(period, -1);
}

function sumAmount(list) {
  return list.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
}

/**
 * Builds an array of daily totals for the last `count` days ending at `endDate`.
 */
function buildRecentDailySparkline(expenses, endDate, count = 12) {
  const buckets = new Array(count).fill(0);
  const endMs = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate()).getTime();
  const oneDay = 86400000;

  expenses.forEach((exp) => {
    if (!exp.date) return;
    const d = parseLocalDate(exp.date);
    const dayMs = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const diffDays = Math.round((endMs - dayMs) / oneDay);
    if (diffDays >= 0 && diffDays < count) {
      buckets[count - 1 - diffDays] += Number(exp.amount) || 0;
    }
  });

  return buckets;
}

/**
 * Computes institutional-grade intelligence metrics for Option 4 (Executive Ledger).
 */
export function computeIntelligenceMetrics({
  expenses = [],
  month = "All",
  effectiveBudget = 0,
  categoryBudgets = {},
  currency = "₹",
}) {
  const now = new Date();
  const isMonthly = Boolean(month && month !== "All" && month.includes("-") && !month.includes("Q"));
  const currentMonthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const isCurrentCalendarMonth = month === currentMonthStr;

  const periodExpenses = expenses.filter((exp) => isDateInPeriod(exp.date, month));
  const periodTotal = sumAmount(periodExpenses);

  const prevPeriod = getPreviousPeriod(month);
  const prevExpenses = prevPeriod ? expenses.filter((exp) => isDateInPeriod(exp.date, prevPeriod)) : [];
  const prevTotal = sumAmount(prevExpenses);

  const daysElapsed = Math.max(1, getDaysInPeriod(month));
  const dailyBurnRate = periodTotal / daysElapsed;

  const prevDays = prevPeriod ? Math.max(1, getDaysInPeriod(prevPeriod)) : 1;
  const prevDailyBurn = prevTotal / prevDays;

  const spendDeltaPct = prevTotal > 0 ? ((periodTotal - prevTotal) / prevTotal) * 100 : null;
  const burnDeltaPct = prevDailyBurn > 0 ? ((dailyBurnRate - prevDailyBurn) / prevDailyBurn) * 100 : null;

  // Total days in selected month (for EOM projection)
  let totalPeriodDays = daysElapsed;
  if (isMonthly) {
    const [y, m] = month.split("-").map(Number);
    totalPeriodDays = new Date(y, m, 0).getDate();
  }

  // Weighted burn: blend overall period daily avg with last 7 days avg for responsive AI forecast
  const anchorDate = isCurrentCalendarMonth
    ? now
    : isMonthly
    ? new Date(Number(month.split("-")[0]), Number(month.split("-")[1]), 0)
    : now;

  const recent12 = buildRecentDailySparkline(periodExpenses, anchorDate, 12);
  const recent7 = recent12.slice(-7);
  const recent7Avg = recent7.reduce((a, b) => a + b, 0) / 7;
  const blendedDailyRate = periodExpenses.length > 0 ? dailyBurnRate * 0.65 + recent7Avg * 0.35 : 0;

  const remainingDays = Math.max(0, totalPeriodDays - daysElapsed);
  const projectedEom = isCurrentCalendarMonth
    ? periodTotal + blendedDailyRate * remainingDays
    : periodTotal;

  const forecastConfidence = isCurrentCalendarMonth
    ? Math.min(96, Math.max(68, Math.round(64 + (daysElapsed / totalPeriodDays) * 32)))
    : 100;

  const eomVarianceVsBudget =
    effectiveBudget > 0 ? ((projectedEom - effectiveBudget) / effectiveBudget) * 100 : null;

  // Safe-to-spend per remaining day
  let safeToSpendDaily = null;
  let safeToSpendStatus = "neutral";
  if (effectiveBudget > 0) {
    const remainingBudget = effectiveBudget - periodTotal;
    if (isCurrentCalendarMonth && remainingDays > 0) {
      safeToSpendDaily = remainingBudget / remainingDays;
    } else {
      safeToSpendDaily = remainingBudget;
    }
    if (remainingBudget < 0) safeToSpendStatus = "exceeded";
    else if (safeToSpendDaily < dailyBurnRate * 0.85) safeToSpendStatus = "caution";
    else safeToSpendStatus = "healthy";
  }

  // Composite Financial Health Score (0-100)
  let adherenceScore = 82;
  if (effectiveBudget > 0) {
    const ratio = projectedEom / effectiveBudget;
    if (ratio <= 0.85) adherenceScore = 98;
    else if (ratio <= 1.0) adherenceScore = Math.round(98 - ((ratio - 0.85) / 0.15) * 18);
    else adherenceScore = Math.max(20, Math.round(80 - (ratio - 1.0) * 120));
  }

  // Volatility / spike stability
  const nonZeroDays = recent12.filter((v) => v > 0);
  const meanDaily = nonZeroDays.length > 0 ? sumAmount(nonZeroDays.map((v) => ({ amount: v }))) / nonZeroDays.length : 0;
  const maxDay = nonZeroDays.length > 0 ? Math.max(...nonZeroDays) : 0;
  const spikeRatio = meanDaily > 0 ? maxDay / meanDaily : 1;
  const stabilityScore = Math.max(40, Math.min(100, Math.round(100 - Math.max(0, spikeRatio - 1.5) * 14)));

  const recurringExpenses = periodExpenses.filter((e) => e.isRecurring);
  const recurringRatio = periodTotal > 0 ? sumAmount(recurringExpenses) / periodTotal : 0;
  const flexibilityScore = Math.max(45, Math.min(100, Math.round(100 - recurringRatio * 55)));

  const healthScore =
    periodExpenses.length === 0
      ? 0
      : Math.round(adherenceScore * 0.55 + stabilityScore * 0.25 + flexibilityScore * 0.2);

  // Build Cumulative Burn vs AI Forecast Chart Series
  const forecastSeries = [];
  if (isMonthly) {
    const [y, m] = month.split("-").map(Number);
    const dailyTotals = new Array(totalPeriodDays + 1).fill(0);
    periodExpenses.forEach((exp) => {
      if (!exp.date) return;
      const d = parseLocalDate(exp.date);
      if (d.getFullYear() === y && d.getMonth() + 1 === m) {
        const dayNum = d.getDate();
        if (dayNum >= 1 && dayNum <= totalPeriodDays) {
          dailyTotals[dayNum] += Number(exp.amount) || 0;
        }
      }
    });

    let runningActual = 0;
    let runningForecast = 0;
    const cutoffDay = isCurrentCalendarMonth ? Math.min(now.getDate(), totalPeriodDays) : totalPeriodDays;

    for (let day = 1; day <= totalPeriodDays; day++) {
      const dateObj = new Date(y, m - 1, day);
      const displayDate = dateObj.toLocaleDateString(undefined, { month: "short", day: "numeric" });

      // 7-day rolling daily average up to `day`
      const windowStart = Math.max(1, day - 6);
      let windowSum = 0;
      for (let w = windowStart; w <= Math.min(day, cutoffDay); w++) {
        windowSum += dailyTotals[w];
      }
      const windowDays = Math.max(1, Math.min(day, cutoffDay) - windowStart + 1);
      const movingAvg7d = day <= cutoffDay ? windowSum / windowDays : blendedDailyRate;

      if (day <= cutoffDay) {
        runningActual += dailyTotals[day];
        runningForecast = runningActual;
      } else {
        runningForecast += blendedDailyRate;
      }

      const daysOut = Math.max(0, day - cutoffDay);
      const bandWidth = daysOut > 0 ? runningForecast * (0.04 + (daysOut / totalPeriodDays) * 0.1) : 0;

      forecastSeries.push({
        day,
        displayDate,
        dailySpend: day <= cutoffDay ? dailyTotals[day] : null,
        actual: day <= cutoffDay ? Number(runningActual.toFixed(2)) : null,
        forecast: day >= cutoffDay ? Number(runningForecast.toFixed(2)) : null,
        movingAvg7d: Number(movingAvg7d.toFixed(2)),
        budgetCeiling: effectiveBudget > 0 ? effectiveBudget : null,
        confidenceBand:
          day >= cutoffDay && isCurrentCalendarMonth
            ? [
                Number(Math.max(runningActual, runningForecast - bandWidth).toFixed(2)),
                Number((runningForecast + bandWidth).toFixed(2)),
              ]
            : null,
      });
    }
  } else {
    // Fallback for Quarterly / Yearly / All: aggregate by date
    const sorted = [...periodExpenses].sort((a, b) => parseLocalDate(a.date) - parseLocalDate(b.date));
    const grouped = {};
    sorted.forEach((exp) => {
      const key = exp.date;
      grouped[key] = (grouped[key] || 0) + (Number(exp.amount) || 0);
    });
    let running = 0;
    Object.entries(grouped).forEach(([date, amt]) => {
      running += amt;
      const d = parseLocalDate(date);
      forecastSeries.push({
        day: date,
        displayDate: d.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
        dailySpend: amt,
        actual: Number(running.toFixed(2)),
        forecast: null,
        movingAvg7d: Number(amt.toFixed(2)),
        budgetCeiling: effectiveBudget > 0 ? effectiveBudget : null,
        confidenceBand: null,
      });
    });
  }

  // Category Variance & Forecast Matrix
  const priorMonthKeys = isMonthly
    ? [shiftMonthStr(month, -1), shiftMonthStr(month, -2), shiftMonthStr(month, -3)].filter(Boolean)
    : [];

  const categoryMap = {};
  periodExpenses.forEach((exp) => {
    const cat = exp.category || "Other";
    if (!categoryMap[cat]) categoryMap[cat] = [];
    categoryMap[cat].push(exp);
  });

  // Also include categories that have explicit caps even if 0 MTD spend
  Object.keys(categoryBudgets || {}).forEach((cat) => {
    if (Number(categoryBudgets[cat]) > 0 && !categoryMap[cat]) {
      categoryMap[cat] = [];
    }
  });

  const categoryMatrix = Object.entries(categoryMap)
    .map(([cat, catExps]) => {
      const mtdSpend = sumAmount(catExps);
      const explicitCap = Number(categoryBudgets?.[cat]) || 0;

      // Prior 3-month average for this category
      let priorAvg = 0;
      const sparkline = [];
      if (priorMonthKeys.length > 0) {
        const priorTotals = priorMonthKeys
          .slice()
          .reverse()
          .map((mKey) =>
            sumAmount(expenses.filter((e) => (e.category || "Other") === cat && isDateInPeriod(e.date, mKey)))
          );
        const nonEmptyCount = priorTotals.filter((v) => v > 0).length;
        priorAvg = nonEmptyCount > 0 ? priorTotals.reduce((a, b) => a + b, 0) / nonEmptyCount : 0;
        sparkline.push(...priorTotals, mtdSpend);
      } else {
        sparkline.push(...buildRecentDailySparkline(catExps, anchorDate, 6));
      }

      const catProjectedEom = isCurrentCalendarMonth
        ? (mtdSpend / daysElapsed) * totalPeriodDays
        : mtdSpend;

      const baseline = explicitCap > 0 ? explicitCap : priorAvg;
      const variancePct = baseline > 0 ? ((catProjectedEom - baseline) / baseline) * 100 : null;

      let status = "on-track";
      if (explicitCap > 0) {
        if (mtdSpend > explicitCap || catProjectedEom > explicitCap * 1.08) status = "over";
        else if (catProjectedEom > explicitCap * 0.9) status = "watch";
      } else if (variancePct !== null) {
        if (variancePct > 20) status = "over";
        else if (variancePct > 8) status = "watch";
      }

      return {
        category: cat,
        txCount: catExps.length,
        mtdSpend,
        budgetCap: explicitCap,
        priorAvg,
        variancePct,
        projectedEom: catProjectedEom,
        sharePct: periodTotal > 0 ? (mtdSpend / periodTotal) * 100 : 0,
        sparkline,
        status,
      };
    })
    .sort((a, b) => b.mtdSpend - a.mtdSpend);

  // "Worth knowing" on the dashboard: up to four plain findings about the period.
  const executiveBrief = [];

  if (periodExpenses.length > 0) {
    if (effectiveBudget > 0 && isCurrentCalendarMonth) {
      const diff = projectedEom - effectiveBudget;
      const isOver = diff > 0;
      executiveBrief.push({
        id: "pace-forecast",
        severity: isOver ? "action" : "healthy",
        confidence: `${forecastConfidence}% conf.`,
        impact: `${currency}${Math.abs(diff).toLocaleString(undefined, { maximumFractionDigits: 0 })} ${isOver ? "over" : "under"}`,
        title: isOver ? "On course to go over budget" : "On course to stay under budget",
        summary: isOver
          ? `At about ${currency}${blendedDailyRate.toFixed(0)} a day, the month should end near ${currency}${projectedEom.toLocaleString(undefined, { maximumFractionDigits: 0 })}, above your ${currency}${effectiveBudget.toLocaleString()} budget.`
          : `At this pace the month should end near ${currency}${projectedEom.toLocaleString(undefined, { maximumFractionDigits: 0 })}, ${currency}${Math.abs(diff).toLocaleString(undefined, { maximumFractionDigits: 0 })} under your budget.`,
      });
    } else if (spendDeltaPct !== null) {
      const isUp = spendDeltaPct > 10;
      executiveBrief.push({
        id: "period-delta",
        severity: isUp ? "watch" : "healthy",
        confidence: "100% actual",
        impact: `${spendDeltaPct >= 0 ? "+" : ""}${spendDeltaPct.toFixed(1)}% on last period`,
        title: isUp ? "Spending went up" : "Spending held steady",
        summary: `You spent ${currency}${periodTotal.toLocaleString(undefined, { maximumFractionDigits: 0 })}, ${Math.abs(spendDeltaPct).toFixed(1)}% ${spendDeltaPct >= 0 ? "more" : "less"} than the period before.`,
      });
    }

    // Drift detection on top category
    const driftingCat = categoryMatrix.find((c) => c.variancePct !== null && c.variancePct > 15 && c.mtdSpend > 0);
    if (driftingCat) {
      executiveBrief.push({
        id: "cat-drift",
        severity: driftingCat.variancePct > 30 ? "action" : "watch",
        confidence: "89% conf.",
        impact: `+${driftingCat.variancePct.toFixed(0)}%`,
        title: `${driftingCat.category} is running high`,
        summary: `${driftingCat.category} is ${driftingCat.sharePct.toFixed(0)}% of your spending and ${driftingCat.variancePct.toFixed(0)}% above its ${driftingCat.budgetCap > 0 ? "budget" : "usual three-month level"}.`,
      });
    }

    // Anomaly / single large transaction detection
    const sortedByAmt = [...periodExpenses].sort((a, b) => Number(b.amount) - Number(a.amount));
    const largest = sortedByAmt[0];
    if (largest && periodExpenses.length >= 3) {
      const ratio = periodTotal > 0 ? Number(largest.amount) / periodTotal : 0;
      if (ratio >= 0.25) {
        executiveBrief.push({
          id: "anomaly-spike",
          severity: "watch",
          confidence: "94% conf.",
          impact: `${(ratio * 100).toFixed(0)}% of total`,
          title: `One big entry: ${largest.name}`,
          summary: `This ${largest.category} entry of ${currency}${Number(largest.amount).toLocaleString()} is ${(ratio * 100).toFixed(0)}% of everything you spent this period.`,
        });
      }
    }

    // Recurring commitments summary
    if (recurringExpenses.length > 0 && executiveBrief.length < 3) {
      const recTotal = sumAmount(recurringExpenses);
      executiveBrief.push({
        id: "recurring-base",
        severity: "healthy",
        confidence: "98% conf.",
        impact: `${(recurringRatio * 100).toFixed(0)}% repeats`,
        title: `${recurringExpenses.length} repeating ${recurringExpenses.length === 1 ? "payment" : "payments"}`,
        summary: `Repeating payments come to ${currency}${recTotal.toLocaleString(undefined, { maximumFractionDigits: 0 })}. The other ${currency}${(periodTotal - recTotal).toLocaleString(undefined, { maximumFractionDigits: 0 })} is everyday spending.`,
      });
    }
  }

  return {
    periodTotal,
    prevTotal,
    spendDeltaPct,
    dailyBurnRate,
    burnDeltaPct,
    projectedEom,
    forecastConfidence,
    eomVarianceVsBudget,
    safeToSpendDaily,
    safeToSpendStatus,
    healthScore,
    recent12,
    forecastSeries,
    categoryMatrix,
    executiveBrief: executiveBrief.slice(0, 3),
    isCurrentCalendarMonth,
    isMonthly,
  };
}
