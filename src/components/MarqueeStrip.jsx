import React from "react";
import { Landmark, ReceiptText, SlidersHorizontal, Download } from "lucide-react";

const highlights = [
  { icon: Landmark, label: "Cloud synced", detail: "Firebase Auth & Firestore" },
  { icon: ReceiptText, label: "Receipt scan", detail: "Optional Gemini Vision fill" },
  { icon: SlidersHorizontal, label: "Category caps", detail: "Custom thresholds & alerts" },
  { icon: Download, label: "Portable data", detail: "One-click CSV export" },
];

export default function MarqueeStrip() {
  return (
    <section className="capability-strip" aria-label="Core capabilities">
      <div className="capability-strip-inner">
        {highlights.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <div
                style={{
                  width: "38px",
                  height: "38px",
                  borderRadius: "var(--radius-sm)",
                  background: "var(--primary-soft)",
                  color: "var(--primary)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
                aria-hidden="true"
              >
                <Icon size={18} />
              </div>
              <div>
                <div style={{ fontSize: "14px", fontWeight: 700, color: "var(--text-main)" }}>
                  {item.label}
                </div>
                <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>{item.detail}</div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
