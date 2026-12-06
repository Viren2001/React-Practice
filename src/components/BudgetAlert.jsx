import React from "react";
import { AlertTriangle, TrendingUp, CheckCircle } from "lucide-react";

function BudgetAlert({ spent, budget, currency = "₹", alertThreshold = 80 }) {
  if (!budget || budget <= 0) return null;

  const percentage = (spent / budget) * 100;

  if (percentage < Math.min(50, alertThreshold - 10)) return null;

  let alertType, icon, message;

  if (percentage >= 100) {
    alertType = "danger";
    icon = <AlertTriangle size={18} />;
    message = `Budget exceeded: ${currency}${spent.toFixed(2)} of ${currency}${budget.toFixed(2)} (${percentage.toFixed(0)}%).`;
  } else if (percentage >= alertThreshold) {
    alertType = "warning";
    icon = <TrendingUp size={18} />;
    message = `${percentage.toFixed(0)}% of your budget used (${currency}${(budget - spent).toFixed(2)} remaining).`;
  } else {
    alertType = "info";
    icon = <CheckCircle size={18} />;
    message = `${percentage.toFixed(0)}% of your budget used. Spending is on pace.`;
  }

  return (
    <div className={`status-banner status-banner-${alertType === "danger" ? "error" : "warning"}`} role="status">
      <span style={{ display: "inline-flex", alignItems: "center", gap: "10px" }}>
        <span aria-hidden="true">{icon}</span>
        <span>{message}</span>
      </span>
    </div>
  );
}

export default BudgetAlert;
