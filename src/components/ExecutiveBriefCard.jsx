import React from "react";
import { AlertCircle, CheckCircle2, Eye } from "lucide-react";
import { ExecutiveBriefSkeleton } from "./Skeleton";

const SEVERITY_META = {
  action: { label: "Act now", icon: AlertCircle, className: "brief-pill-action" },
  watch: { label: "Watch this", icon: Eye, className: "brief-pill-watch" },
  healthy: { label: "Good", icon: CheckCircle2, className: "brief-pill-healthy" },
};

export default function ExecutiveBriefCard({ brief = [], isLoaded = true, onOpenReports }) {
  return (
    <section className="card card-static executive-brief-card" aria-label="Things worth knowing">
      <div className="executive-brief-header">
        <div>
          <h3 className="ev-section-title">Worth knowing</h3>
          <p className="ev-section-sub">What stands out this period</p>
        </div>
        {onOpenReports && (
          <button type="button" className="btn-secondary brief-reports-btn" onClick={onOpenReports}>
            Reports
          </button>
        )}
      </div>

      {!isLoaded ? (
        <ExecutiveBriefSkeleton items={3} />
      ) : brief.length === 0 ? (
        <div className="executive-brief-empty">
          Log a few entries in this period and anything unusual will show up here.
        </div>
      ) : (
        <ol className="executive-brief-list content-reveal">
          {brief.map((item, idx) => {
            const meta = SEVERITY_META[item.severity] || SEVERITY_META.healthy;
            const Icon = meta.icon;
            return (
              <li key={item.id} className="executive-brief-item">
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
                  <span className="brief-impact">{item.impact}</span>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
