import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { getCategoryIcon } from "../utils/categoryIcons";
import { parseLocalDate } from "../utils/dateUtils";
import { collapseDrawer } from "../utils/motionPresets";

const MAX_DRAWER_ENTRIES = 5;

const Keyhole = () => (
  <svg viewBox="0 0 28 28" className="dw-lock" aria-hidden="true">
    <circle cx="14" cy="14" r="13" />
    <path d="M14 8a3.2 3.2 0 0 0-1.6 6L11.4 20h5.2L15.6 14A3.2 3.2 0 0 0 14 8Z" />
  </svg>
);

/** Spending by category as a wall of deposit boxes. A box is as wide as its share; opening one shows what is inside. */
export default function DepositWall({ expenses, limits = {}, currency = "₹", onOpenLedger }) {
  const navigate = useNavigate();
  const [openName, setOpenName] = useState(null);

  const byCategory = {};
  expenses.forEach((e) => {
    const name = e.category || "Other";
    byCategory[name] ??= { name, total: 0, entries: [] };
    byCategory[name].total += Number(e.amount);
    byCategory[name].entries.push(e);
  });
  const boxes = Object.values(byCategory).sort((a, b) => b.total - a.total);
  const grandTotal = boxes.reduce((sum, box) => sum + box.total, 0) || 1;
  const open = boxes.find((box) => box.name === openName);

  const money = (value) => `${currency}${Number(value).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;

  return (
    <div className="dw">
      <div className="dw-wall">
        {boxes.map((box, i) => {
          const share = (box.total / grandTotal) * 100;
          const limit = Number(limits[box.name]) || 0;
          return (
            <button
              key={box.name}
              type="button"
              className={`dw-box${i < 1 ? " is-large" : i < 4 ? " is-medium" : ""}${openName === box.name ? " is-open" : ""}`}
              style={{ "--share": Math.max(share, 4), "--i": i }}
              onClick={() => setOpenName((name) => (name === box.name ? null : box.name))}
              aria-expanded={openName === box.name}
              aria-controls="deposit-drawer"
            >
              <span className="dw-top">
                <span className="dw-icon" aria-hidden="true">{getCategoryIcon(box.name)}</span>
                <Keyhole />
              </span>
              <span className="dw-name">{box.name}</span>
              <span className="dw-row">
                <span className="dw-total font-mono-num" style={{ "--chars": money(box.total).length }}>{money(box.total)}</span>
                <span className="dw-share font-mono-num">{share < 1 ? "<1" : Math.round(share)}%</span>
              </span>
              {limit > 0 && (
                <span className={`dw-limit${box.total > limit ? " is-over" : ""}`}>
                  <i style={{ width: `${Math.min(100, (box.total / limit) * 100)}%` }} />
                  <small>{box.total > limit ? `${money(box.total - limit)} over limit` : `${money(limit - box.total)} left`}</small>
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div id="deposit-drawer" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          {open && (
            <motion.div key={open.name} variants={collapseDrawer} initial="initial" animate="animate" exit="exit">
              <div className="dw-drawer">
                <div className="dw-drawer-head">
                  <h3 className="ev-section-title">Inside {open.name}</h3>
                  <p>
                    {open.entries.length} {open.entries.length === 1 ? "entry" : "entries"}, {money(open.total / open.entries.length)} on average
                  </p>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      onOpenLedger?.(open.name);
                      navigate("/expenses");
                    }}
                  >
                    <span>Open in ledger</span>
                    <ArrowRight size={15} aria-hidden="true" />
                  </button>
                </div>
                <ul>
                  {[...open.entries]
                    .sort((a, b) => Number(b.amount) - Number(a.amount))
                    .slice(0, MAX_DRAWER_ENTRIES)
                    .map((entry) => (
                      <li key={entry.id}>
                        <span>{entry.name}</span>
                        <small>{parseLocalDate(entry.date).toLocaleDateString(undefined, { day: "numeric", month: "short" })}</small>
                        <b className="font-mono-num">{money(entry.amount)}</b>
                      </li>
                    ))}
                </ul>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
