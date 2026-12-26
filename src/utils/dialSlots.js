import { getLocalDate, isDateInPeriod, parseLocalDate } from "./dateUtils";

const MAX_ALL_TIME_MONTHS = 24;
const pad = (n) => String(n).padStart(2, "0");
const monthKey = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;

const monthSlot = (date) => ({
  key: monthKey(date),
  mark: date.toLocaleDateString(undefined, { month: "short" }),
  big: date.toLocaleDateString(undefined, { month: "short" }),
  small: String(date.getFullYear()),
  label: date.toLocaleDateString(undefined, { month: "long", year: "numeric" }),
  matches: (iso) => iso.slice(0, 7) === monthKey(date),
});

const daySlot = (date) => {
  const iso = getLocalDate(date);
  return {
    key: iso,
    mark: String(date.getDate()),
    big: pad(date.getDate()),
    small: date.toLocaleDateString(undefined, { weekday: "long" }),
    label: date.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" }),
    matches: (value) => value.slice(0, 10) === iso,
  };
};

const weekSlot = (start, end, number) => {
  const [from, to] = [getLocalDate(start), getLocalDate(end)];
  const short = (d) => d.toLocaleDateString(undefined, { day: "numeric", month: "short" });
  return {
    key: from,
    mark: String(number),
    big: `W${number}`,
    small: `from ${short(start)}`,
    label: `${short(start)} to ${short(end)}`,
    matches: (value) => value.slice(0, 10) >= from && value.slice(0, 10) <= to,
  };
};

function slotsFor(period, expenses) {
  if (period === "All") {
    const dates = expenses.map((e) => e.date).filter(Boolean).sort();
    if (dates.length === 0) return [monthSlot(new Date())];
    const first = parseLocalDate(dates[0]);
    const last = parseLocalDate(dates.at(-1));
    const count = (last.getFullYear() - first.getFullYear()) * 12 + last.getMonth() - first.getMonth() + 1;
    const shown = Math.min(count, MAX_ALL_TIME_MONTHS);
    return Array.from({ length: shown }, (_, i) =>
      monthSlot(new Date(last.getFullYear(), last.getMonth() - shown + 1 + i, 1))
    );
  }

  const [yearText, part] = period.split("-");
  const year = Number(yearText);
  if (!part) return Array.from({ length: 12 }, (_, i) => monthSlot(new Date(year, i, 1)));

  if (part.startsWith("Q")) {
    const firstMonth = (Number(part.slice(1)) - 1) * 3;
    const quarterEnd = new Date(year, firstMonth + 3, 0);
    const slots = [];
    for (let day = 1; ; day += 7) {
      const start = new Date(year, firstMonth, day);
      if (start > quarterEnd) return slots;
      const end = new Date(year, firstMonth, day + 6);
      slots.push(weekSlot(start, end > quarterEnd ? quarterEnd : end, slots.length + 1));
    }
  }

  const days = new Date(year, Number(part), 0).getDate();
  return Array.from({ length: days }, (_, i) => daySlot(new Date(year, Number(part) - 1, i + 1)));
}

/**
 * The stops around the Overview dial: days for a month, weeks for a quarter, months for a year
 * or all time (the latest 24). Each stop carries its entries, largest first, and their total.
 */
export function buildDialSlots(period, expenses, today = getLocalDate()) {
  const inPeriod = expenses.filter((e) => isDateInPeriod(e.date, period));
  return slotsFor(period, inPeriod).map(({ matches, ...slot }) => {
    const entries = inPeriod.filter((e) => matches(e.date)).sort((a, b) => Number(b.amount) - Number(a.amount));
    return {
      ...slot,
      entries,
      total: entries.reduce((sum, e) => sum + Number(e.amount), 0),
      isNow: matches(today),
      isFuture: slot.key > today.slice(0, slot.key.length),
    };
  });
}
