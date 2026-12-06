import React from "react";
import { AlertTriangle } from "lucide-react";

function BudgetProgress({ spent, budget, currency = "₹" }) {
  const ratio = budget > 0 ? Math.min(spent / budget, 1) : 0;
  const percentage = ratio * 100;
  const isOverBudget = spent > budget && budget > 0;

  const getColor = () => {
    if (!budget) return "var(--border-strong)";
    if (percentage >= 100) return "var(--danger)";
    if (percentage >= 80) return "var(--warning)";
    return "var(--success)";
  };

  return (
    <div style={{ marginTop: "16px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px", alignItems: "center" }}>
        <span className="card-label" style={{ marginBottom: 0 }}>
          Budget progress
        </span>
        <span className="font-mono-num" style={{ fontSize: "14px", fontWeight: 700, color: getColor() }}>
          {percentage.toFixed(0)}%
        </span>
      </div>

      <div className="progress-track">
        <div
          className="progress-fill"
          style={{
            transform: `scaleX(${ratio})`,
            backgroundColor: getColor(),
          }}
        />
      </div>

      <div
        className="font-mono-num"
        style={{ display: "flex", justifyContent: "space-between", marginTop: "8px", fontSize: "12px", color: "var(--text-muted)" }}
      >
        <span>Spent: {currency}{spent.toFixed(2)}</span>
        <span>Budget: {budget > 0 ? `${currency}${budget.toFixed(2)}` : "Not set"}</span>
      </div>

      {isOverBudget && (
        <div
          className="status-banner status-banner-error"
          style={{ marginTop: "12px", marginBottom: 0, padding: "10px 12px", fontSize: "12px" }}
        >
          <span style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
            <AlertTriangle size={16} aria-hidden="true" />
            <span>Monthly budget limit exceeded.</span>
          </span>
        </div>
      )}
    </div>
  );
}

export default BudgetProgress;
