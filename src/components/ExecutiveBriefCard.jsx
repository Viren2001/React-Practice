import React from "react";
import { motion } from "framer-motion";
import { Sparkles, AlertCircle, CheckCircle2, Eye } from "lucide-react";
import Skeleton from "./Skeleton";
import { staggerContainer, staggerItem } from "../utils/motionPresets";

const SEVERITY_META = {
  action: { label: "Action", icon: AlertCircle, className: "brief-pill-action" },
  watch: { label: "Watch", icon: Eye, className: "brief-pill-watch" },
  healthy: { label: "Healthy", icon: CheckCircle2, className: "brief-pill-healthy" },
};

export default function ExecutiveBriefCard({ brief = [], isLoaded = true, onOpenReports }) {
  return (
    <section className="card card-static executive-brief-card" aria-label="AI Executive Brief">
      <div className="executive-brief-header">
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <div className="executive-brief-icon" aria-hidden="true">
            <Sparkles size={15} />
          </div>
          <div>
            <h3 className="executive-brief-title">AI Executive Brief</h3>
            <p className="executive-brief-subtitle">Confidence-scored signals for this ledger</p>
          </div>
        </div>
        {onOpenReports && (
          <button type="button" className="btn-secondary brief-reports-btn" onClick={onOpenReports}>
            Deep dive
          </button>
        )}
      </div>

      {!isLoaded ? (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginTop: "12px" }}>
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} style={{ width: "100%", height: "72px" }} />
          ))}
        </div>
      ) : brief.length === 0 ? (
        <div className="executive-brief-empty">
          Log at least a few transactions in this period to unlock automated variance, drift, and anomaly signals.
        </div>
      ) : (
        <motion.ol
          className="executive-brief-list"
          variants={staggerContainer}
          initial="initial"
          animate="animate"
        >
          {brief.map((item, idx) => {
            const meta = SEVERITY_META[item.severity] || SEVERITY_META.healthy;
            const Icon = meta.icon;
            return (
              <motion.li key={item.id} className="executive-brief-item" variants={staggerItem}>
                <div className="executive-brief-item-top">
                  <span className="executive-brief-index font-mono-num">0{idx + 1}</span>
                  <span className="executive-brief-item-title">{item.title}</span>
                  <span className={`brief-pill ${meta.className}`}>
                    <Icon size={11} aria-hidden="true" />
                    <span>{meta.label}</span>
                  </span>
                </div>
                <p className="executive-brief-summary">{item.summary}</p>
                <div className="executive-brief-meta font-mono-num">
                  <span className="brief-confidence">{item.confidence}</span>
                  <span className="brief-impact">{item.impact}</span>
                </div>
              </motion.li>
            );
          })}
        </motion.ol>
      )}
    </section>
  );
}
