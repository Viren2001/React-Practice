import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Layers, X } from "lucide-react";
import { getCategoryIcon } from "../utils/categoryIcons";
import { MicroSparkline } from "./TelemetryStrip";
import Skeleton from "./Skeleton";
import { DURATION, EASE, fadeUp, listRow } from "../utils/motionPresets";

export default function CategoryVarianceMatrix({
  rows = [],
  isLoaded = true,
  currency = "₹",
  selectedCategory = null,
  onSelectCategory,
}) {
  return (
    <motion.section
      className="card card-static variance-matrix-card"
      aria-label="Category Variance and Forecast Matrix"
      {...fadeUp}
    >
      <div className="variance-matrix-header">
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <Layers size={18} color="var(--primary)" aria-hidden="true" />
          <div>
            <h3 style={{ margin: 0, fontSize: "17px", fontWeight: 700 }}>
              Category Variance &amp; Forecast Matrix
            </h3>
            <p style={{ margin: "2px 0 0 0", fontSize: "12.5px", color: "var(--text-muted)" }}>
              Click any category row to filter the recent ledger below.
            </p>
          </div>
        </div>

        <AnimatePresence>
          {selectedCategory && (
            <motion.button
              type="button"
              className="btn-secondary"
              style={{ fontSize: "12.5px", padding: "6px 12px" }}
              onClick={() => onSelectCategory(null)}
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ duration: DURATION.fast, ease: EASE.out }}
            >
              <X size={13} aria-hidden="true" />
              <span>Clear filter: {selectedCategory}</span>
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      {!isLoaded ? (
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} style={{ width: "100%", height: "44px" }} />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div style={{ padding: "24px 0", textAlign: "center", color: "var(--text-muted)", fontSize: "13.5px" }}>
          No category activity recorded for this period.
        </div>
      ) : (
        <div className="variance-table-wrap">
          <table className="variance-table">
            <thead>
              <tr>
                <th>Category</th>
                <th className="num-col">MTD Spend</th>
                <th className="num-col">Cap / 3m Avg</th>
                <th>Trend</th>
                <th className="num-col">Variance</th>
                <th className="num-col">Projected EOM</th>
                <th className="status-col">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, idx) => {
                const isSelected = selectedCategory === row.category;
                const baseline = row.budgetCap > 0 ? row.budgetCap : row.priorAvg;
                const ratio = baseline > 0 ? Math.min(row.mtdSpend / baseline, 1) : 0;

                return (
                  <motion.tr
                    key={row.category}
                    className={isSelected ? "variance-row-selected" : "variance-row"}
                    {...listRow(idx)}
                    onClick={() => onSelectCategory(isSelected ? null : row.category)}
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onSelectCategory(isSelected ? null : row.category);
                      }
                    }}
                  >
                    <td className="variance-cat-td" data-label="Category">
                      <div className="variance-cat-cell">
                        <span className="variance-cat-icon" aria-hidden="true">
                          {getCategoryIcon(row.category)}
                        </span>
                        <div>
                          <div className="variance-cat-name">{row.category}</div>
                          <div className="variance-cat-meta font-mono-num">
                            {row.txCount} tx · {row.sharePct.toFixed(0)}% share
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="num-col font-mono-num variance-strong" data-label="MTD Spend">
                      {currency}
                      {row.mtdSpend.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>

                    <td className="num-col font-mono-num" data-label="Cap / 3m Avg">
                      {baseline > 0 ? (
                        <div className="variance-baseline-cell">
                          <span>
                            {currency}
                            {baseline.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                            <span className="variance-baseline-tag">
                              {row.budgetCap > 0 ? " cap" : " avg"}
                            </span>
                          </span>
                          <div className="variance-mini-bar">
                            <motion.div
                              className="variance-mini-bar-fill"
                              initial={{ scaleX: 0 }}
                              animate={{ scaleX: ratio }}
                              transition={{ duration: 0.5, ease: EASE.out }}
                              style={{
                                width: "100%",
                                transformOrigin: "left center",
                                backgroundColor:
                                  row.status === "over"
                                    ? "var(--danger)"
                                    : row.status === "watch"
                                    ? "var(--warning)"
                                    : "var(--primary)",
                              }}
                            />
                          </div>
                        </div>
                      ) : (
                        <span style={{ color: "var(--text-muted)" }}>—</span>
                      )}
                    </td>

                    <td className="variance-trend-td" data-label="Trend">
                      <MicroSparkline
                        data={row.sparkline}
                        width={64}
                        height={22}
                        color={row.status === "over" ? "var(--danger)" : "var(--primary)"}
                      />
                    </td>

                    <td className="num-col font-mono-num" data-label="Variance">
                      {row.variancePct === null ? (
                        <span style={{ color: "var(--text-muted)" }}>—</span>
                      ) : (
                        <span
                          className={`variance-delta ${
                            row.variancePct > 12
                              ? "variance-delta-up"
                              : row.variancePct < -5
                              ? "variance-delta-down"
                              : ""
                          }`}
                        >
                          {row.variancePct >= 0 ? "+" : ""}
                          {row.variancePct.toFixed(1)}%
                        </span>
                      )}
                    </td>

                    <td className="num-col font-mono-num" data-label="Projected EOM">
                      {currency}
                      {row.projectedEom.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                    </td>

                    <td className="status-col variance-status-td" data-label="Status">
                      <span className={`variance-status-badge variance-status-${row.status}`}>
                        <span className="variance-status-dot" aria-hidden="true" />
                        {row.status === "over" ? "Over" : row.status === "watch" ? "Watch" : "On Track"}
                      </span>
                    </td>
                  </motion.tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </motion.section>
  );
}
