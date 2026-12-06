import React from "react";

const pillars = [
  { value: "4", label: "Focused workspaces", sub: "Overview, Ledger, Reports, and Settings" },
  { value: "10+", label: "Built-in categories", sub: "Expandable with your own custom tags" },
  { value: "0–100", label: "Money Health score", sub: "Computed live from budget, burn rate & spread" },
  { value: "CSV", label: "Instant export", sub: "Download any period or your full history" },
];

export default function StatsCounter() {
  return (
    <section className="landing-section" style={{ paddingBottom: 0 }} aria-label="Product overview">
      <div className="capability-strip-inner" style={{ padding: 0 }}>
        {pillars.map((stat) => (
          <div
            key={stat.label}
            className="capability-stat-item"
            style={{
              background: "var(--bg-card)",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius-lg)",
              padding: "var(--space-4)",
            }}
          >
            <div className="capability-stat-value font-mono-num">{stat.value}</div>
            <div className="capability-stat-label">{stat.label}</div>
            <div className="capability-stat-sub">{stat.sub}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
