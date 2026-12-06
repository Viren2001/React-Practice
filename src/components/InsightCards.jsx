import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { TrendingDown, AlertTriangle, Lightbulb } from "lucide-react";

const InsightCards = ({ insights }) => {
  if (!insights || insights.length === 0) return null;

  const getIcon = (type) => {
    switch (type) {
      case "warning":
        return <AlertTriangle size={18} />;
      case "success":
        return <TrendingDown size={18} />;
      default:
        return <Lightbulb size={18} />;
    }
  };

  return (
    <div className="insights-grid" aria-label="Spending insights">
      <AnimatePresence>
        {insights.map((insight, index) => {
          const variant = insight.type === "warning" || insight.type === "success" ? insight.type : "info";
          return (
            <motion.div
              key={insight.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, delay: index * 0.05, ease: [0.22, 1, 0.36, 1] }}
              className={`insight-card-row ${variant}`}
            >
              <div className="insight-icon-wrap" aria-hidden="true">
                {getIcon(insight.type)}
              </div>
              <div style={{ minWidth: 0 }}>
                <h4 style={{ margin: "0 0 4px 0", fontSize: "14px", fontWeight: 700, color: "var(--text-main)" }}>
                  {insight.title}
                </h4>
                <p style={{ margin: 0, fontSize: "13px", color: "var(--text-muted)", lineHeight: 1.45 }}>
                  {insight.description}
                </p>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};

export default InsightCards;
