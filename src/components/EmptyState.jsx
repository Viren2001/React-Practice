import React from "react";
import { Plus, Search, BarChart3, PieChart, Wallet, Inbox } from "lucide-react";

const icons = {
  expenses: <Wallet size={26} />,
  dashboard: <BarChart3 size={26} />,
  reports: <PieChart size={26} />,
  search: <Search size={26} />,
};

function EmptyState({ type = "expenses", title, subtitle, action, hideAction = false }) {
  return (
    <div className="empty-state">
      <div className="empty-state-icon" aria-hidden="true">
        {icons[type] || <Inbox size={26} />}
      </div>
      <h3 className="empty-state-title">{title || "Nothing recorded yet"}</h3>
      <p className="empty-state-subtitle">
        {subtitle || "Log your first expense to start tracking spending and budget pacing."}
      </p>
      {action && !hideAction && (
        <button type="button" className="btn-primary" onClick={action.onClick}>
          <Plus size={16} aria-hidden="true" />
          <span>{action.label}</span>
        </button>
      )}
    </div>
  );
}

export default EmptyState;
