import React, { useState } from "react";

const VARIANT_RADII = {
  rect: "var(--radius-md)",
  circle: "50%",
  pill: "999px",
  text: "6px",
  button: "var(--radius-md)",
};

export function Skeleton({
  className = "",
  style = {},
  variant = "rect",
  width,
  height,
  radius,
  ...rest
}) {
  const resolvedRadius =
    radius ?? style.borderRadius ?? VARIANT_RADII[variant] ?? "var(--radius-md)";

  const baseStyle = {
    width: width ?? style.width,
    height: height ?? style.height,
    ...style,
    borderRadius: resolvedRadius,
  };

  return (
    <div
      aria-hidden="true"
      className={`skeleton-shimmer ${className}`.trim()}
      style={baseStyle}
      {...rest}
    />
  );
}

export function SkeletonText({
  lines = 2,
  lineHeight = 13,
  gap = 8,
  lastLineWidth = "68%",
  className = "",
}) {
  return (
    <div
      aria-hidden="true"
      className={`skeleton-text-group ${className}`.trim()}
      style={{ gap: `${gap}px` }}
    >
      {Array.from({ length: lines }).map((_, idx) => {
        const isLast = idx === lines - 1 && lines > 1;
        return (
          <Skeleton
            key={idx}
            variant="text"
            width={isLast ? lastLineWidth : "100%"}
            height={lineHeight}
          />
        );
      })}
    </div>
  );
}

export function SkeletonImage({
  src,
  alt = "",
  aspectRatio = "16 / 9",
  radius = "var(--radius-md)",
  className = "",
  style = {},
  ...imgProps
}) {
  const [loaded, setLoaded] = useState(false);

  return (
    <div
      className={`skeleton-image-wrap ${className}`.trim()}
      style={{ aspectRatio, borderRadius: radius, ...style }}
    >
      {!loaded && (
        <Skeleton
          radius={radius}
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
        />
      )}
      {src && (
        <img
          src={src}
          alt={alt}
          decoding="async"
          loading="lazy"
          onLoad={() => setLoaded(true)}
          onError={() => setLoaded(true)}
          className="skeleton-image-el"
          style={{ opacity: loaded ? 1 : 0 }}
          {...imgProps}
        />
      )}
    </div>
  );
}

export function SkeletonCard({ children, className = "", style = {} }) {
  return (
    <div className={`card card-static ${className}`.trim()} style={style} aria-hidden="true">
      {children}
    </div>
  );
}

export function ExpenseListSkeleton({
  rows = 5,
  showCheckbox = false,
  showActions = false,
}) {
  const nameWidths = ["36%", "48%", "29%", "42%", "34%", "44%"];
  const metaWidths = ["24%", "28%", "20%", "26%", "22%", "25%"];

  return (
    <ul className="expense-list" aria-hidden="true">
      {Array.from({ length: rows }).map((_, i) => (
        <li key={i} className="expense-item">
          <div className="expense-item-left">
            {showCheckbox && (
              <div className="expense-select-btn" style={{ pointerEvents: "none" }}>
                <Skeleton width={20} height={20} radius="6px" />
              </div>
            )}
            <Skeleton width={42} height={42} radius="var(--radius-sm)" style={{ flexShrink: 0 }} />
            <div className="expense-item-info" style={{ flex: 1 }}>
              <Skeleton
                variant="text"
                width={nameWidths[i % nameWidths.length]}
                height={15}
                style={{ marginBottom: "7px" }}
              />
              <Skeleton
                variant="text"
                width={metaWidths[i % metaWidths.length]}
                height={12}
              />
            </div>
          </div>

          <div className="expense-item-right">
            <Skeleton variant="text" width={82} height={18} />
            {showActions && (
              <div className="expense-item-actions">
                <Skeleton width={36} height={36} radius="var(--radius-sm)" />
                <Skeleton width={36} height={36} radius="var(--radius-sm)" />
              </div>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

export function TelemetryStripSkeleton({ labels }) {
  const defaultLabels = [
    { label: "MTD Spend", hasSpark: true },
    { label: "Daily Burn Rate", hasSpark: true },
    { label: "Projected EOM", hasSpark: false },
    { label: "Safe-to-Spend / Day", hasSpark: false },
    { label: "Health Index", hasSpark: false },
  ];
  const items = labels || defaultLabels;

  return (
    <section className="telemetry-strip" aria-label="Loading financial telemetry" aria-busy="true">
      {items.map((item, idx) => (
        <div key={idx} className="telemetry-card">
          <div className="telemetry-card-top">
            <span className="telemetry-label">{item.label}</span>
            <Skeleton variant="pill" width={54} height={20} />
          </div>
          <div className="telemetry-value-row">
            <Skeleton variant="text" width={110} height={26} />
            {item.hasSpark && <Skeleton width={68} height={24} radius="4px" />}
          </div>
          <div className="telemetry-sub">
            <Skeleton variant="text" width="74%" height={14} />
          </div>
        </div>
      ))}
    </section>
  );
}

export function ForecastChartSkeleton({ heightClass = "chart-container", style = {} }) {
  return (
    <div
      className={`${heightClass} chart-skeleton-shell`.trim()}
      style={style}
      aria-hidden="true"
    >
      <div className="chart-skeleton-plot">
        <div className="chart-skeleton-yaxis">
          {[40, 34, 38, 30].map((w, idx) => (
            <Skeleton key={idx} variant="text" width={w} height={11} />
          ))}
        </div>
        <div className="chart-skeleton-canvas">
          {[0, 1, 2, 3].map((idx) => (
            <div key={idx} className="chart-skeleton-gridline" />
          ))}
          <Skeleton className="chart-skeleton-wave" radius="var(--radius-md)" />
        </div>
      </div>
      <div className="chart-skeleton-xaxis">
        {[1, 2, 3, 4, 5].map((i) => (
          <Skeleton key={i} variant="text" width={38} height={11} />
        ))}
      </div>
    </div>
  );
}

export function ExecutiveBriefSkeleton({ items = 3 }) {
  return (
    <ol className="executive-brief-list" aria-hidden="true">
      {Array.from({ length: items }).map((_, i) => (
        <li key={i} className="executive-brief-item">
          <div className="executive-brief-item-top">
            <Skeleton variant="text" width={20} height={12} />
            <Skeleton variant="text" width="54%" height={14} style={{ flex: 1 }} />
            <Skeleton variant="pill" width={58} height={20} />
          </div>
          <SkeletonText lines={2} lineHeight={12} gap={6} lastLineWidth="78%" />
          <div className="executive-brief-meta">
            <Skeleton variant="text" width={68} height={11} />
            <Skeleton variant="text" width={86} height={11} />
          </div>
        </li>
      ))}
    </ol>
  );
}

export function CategoryVarianceSkeleton({ rows = 4 }) {
  return (
    <div className="variance-table-wrap" aria-hidden="true">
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
          {Array.from({ length: rows }).map((_, i) => (
            <tr key={i} className="variance-row" style={{ cursor: "default" }}>
              <td className="variance-cat-td" data-label="Category">
                <div className="variance-cat-cell">
                  <Skeleton width={30} height={30} radius="8px" style={{ flexShrink: 0 }} />
                  <div style={{ flex: 1, minWidth: 96 }}>
                    <Skeleton variant="text" width="65%" height={14} style={{ marginBottom: "5px" }} />
                    <Skeleton variant="text" width="48%" height={11} />
                  </div>
                </div>
              </td>
              <td className="num-col" data-label="MTD Spend">
                <Skeleton variant="text" width={72} height={15} style={{ marginLeft: "auto" }} />
              </td>
              <td className="num-col" data-label="Cap / 3m Avg">
                <div className="variance-baseline-cell">
                  <Skeleton variant="text" width={66} height={13} />
                  <Skeleton width={72} height={4} radius="999px" />
                </div>
              </td>
              <td className="variance-trend-td" data-label="Trend">
                <Skeleton width={64} height={22} radius="4px" />
              </td>
              <td className="num-col" data-label="Variance">
                <Skeleton variant="text" width={52} height={14} style={{ marginLeft: "auto" }} />
              </td>
              <td className="num-col" data-label="Projected EOM">
                <Skeleton variant="text" width={64} height={14} style={{ marginLeft: "auto" }} />
              </td>
              <td className="status-col variance-status-td" data-label="Status">
                <Skeleton
                  variant="pill"
                  width={74}
                  height={22}
                  style={{ marginLeft: "auto" }}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function MoneyAnalyzerSkeleton() {
  return (
    <div className="money-analyzer-score-grid" aria-hidden="true">
      <div
        style={{
          background: "var(--bg-input)",
          borderRadius: "var(--radius-md)",
          padding: "24px",
          border: "1px solid var(--border)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "14px",
        }}
      >
        <div
          style={{
            position: "relative",
            width: "144px",
            height: "144px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Skeleton variant="circle" width={144} height={144} />
          <div
            style={{
              position: "absolute",
              width: "116px",
              height: "116px",
              borderRadius: "50%",
              background: "var(--bg-input)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px",
            }}
          >
            <Skeleton variant="text" width={46} height={28} />
            <Skeleton variant="text" width={36} height={10} />
          </div>
        </div>
        <Skeleton variant="pill" width={128} height={26} />
      </div>

      <div className="money-analyzer-score-cards">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            style={{
              background: "var(--bg-input)",
              padding: "16px",
              borderRadius: "var(--radius-md)",
              border: "1px solid var(--border)",
              display: "flex",
              flexDirection: "column",
              gap: "10px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <Skeleton width={16} height={16} radius="4px" />
              <Skeleton variant="text" width="58%" height={11} />
            </div>
            <Skeleton variant="text" width="48%" height={22} />
            <Skeleton variant="text" width="80%" height={12} />
          </div>
        ))}
      </div>
    </div>
  );
}

export function DonutChartSkeleton() {
  return (
    <div className="chart-container donut-skeleton-wrap" style={{ height: "300px" }} aria-hidden="true">
      <div className="donut-skeleton-ring">
        <Skeleton
          variant="circle"
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
        />
        <div className="donut-skeleton-cutout" />
      </div>
      <div className="donut-skeleton-legend">
        {[64, 78, 56, 70].map((w, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <Skeleton variant="circle" width={10} height={10} />
            <Skeleton variant="text" width={w} height={12} />
          </div>
        ))}
      </div>
    </div>
  );
}

export function RadarChartSkeleton() {
  return (
    <div className="chart-container radar-skeleton-wrap" style={{ height: "300px" }} aria-hidden="true">
      <div className="radar-skeleton-rings">
        <div className="radar-skeleton-ring" style={{ inset: 0 }} />
        <div className="radar-skeleton-ring" style={{ inset: "26px" }} />
        <div className="radar-skeleton-ring" style={{ inset: "52px" }} />
        <Skeleton variant="circle" width={92} height={92} style={{ opacity: 0.7 }} />
      </div>
    </div>
  );
}

export function SettingsGridSkeleton() {
  return (
    <div className="settings-grid" aria-busy="true" aria-label="Loading settings">
      {/* Profile */}
      <div className="card card-static">
        <div className="settings-card-header">
          <Skeleton width={18} height={18} radius="4px" />
          <Skeleton variant="text" width={90} height={18} />
        </div>
        <div className="settings-card-body">
          <div className="settings-profile-info">
            <Skeleton width={48} height={48} radius="var(--radius-md)" />
            <div style={{ flex: 1 }}>
              <Skeleton variant="text" width="65%" height={16} style={{ marginBottom: "6px" }} />
              <Skeleton variant="text" width="42%" height={12} />
            </div>
          </div>
        </div>
      </div>

      {/* Appearance & Currency */}
      <div className="card card-static">
        <div className="settings-card-header">
          <Skeleton width={18} height={18} radius="4px" />
          <Skeleton variant="text" width={160} height={18} />
        </div>
        <div className="settings-card-body">
          <div className="settings-row">
            <div style={{ flex: 1 }}>
              <Skeleton variant="text" width={110} height={14} style={{ marginBottom: "6px" }} />
              <Skeleton variant="text" width={185} height={12} />
            </div>
            <Skeleton variant="button" width={126} height={44} />
          </div>
          <div className="settings-divider" />
          <div className="palette-picker-block">
            <div>
              <Skeleton variant="text" width={115} height={14} style={{ marginBottom: "6px" }} />
              <Skeleton variant="text" width={215} height={12} />
            </div>
            <div className="palette-grid">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} height={58} radius="var(--radius-md)" />
              ))}
            </div>
          </div>
          <div className="settings-divider" />
          <div className="settings-row">
            <div style={{ flex: 1 }}>
              <Skeleton variant="text" width={125} height={14} style={{ marginBottom: "6px" }} />
              <Skeleton variant="text" width={190} height={12} />
            </div>
            <Skeleton width={150} height={46} radius="var(--radius-md)" />
          </div>
        </div>
      </div>

      {/* Budget Allocation */}
      <div className="card card-static">
        <div className="settings-card-header">
          <Skeleton width={18} height={18} radius="4px" />
          <Skeleton variant="text" width={145} height={18} />
        </div>
        <div className="settings-card-body">
          <div className="settings-row">
            <div style={{ flex: 1 }}>
              <Skeleton variant="text" width={140} height={14} style={{ marginBottom: "6px" }} />
              <Skeleton variant="text" width={180} height={12} />
            </div>
            <Skeleton width={140} height={46} radius="var(--radius-md)" />
          </div>
          <div className="settings-divider" />
          <div className="settings-row">
            <div style={{ flex: 1 }}>
              <Skeleton variant="text" width={135} height={14} style={{ marginBottom: "6px" }} />
              <Skeleton variant="text" width={165} height={12} />
            </div>
            <div style={{ display: "flex", gap: "8px" }}>
              <Skeleton width={150} height={46} radius="var(--radius-md)" />
              <Skeleton width={68} height={46} radius="var(--radius-md)" />
            </div>
          </div>
          <Skeleton variant="text" width={120} height={14} />
          <div className="category-budgets-grid">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="category-budget-item">
                <Skeleton variant="text" width="55%" height={14} />
                <Skeleton height={46} radius="var(--radius-md)" />
              </div>
            ))}
          </div>
          <div style={{ marginTop: "12px", display: "flex", justifyContent: "flex-end" }}>
            <Skeleton variant="button" width={110} height={44} />
          </div>
        </div>
      </div>

      {/* Budget Alerts */}
      <div className="card card-static">
        <div className="settings-card-header">
          <Skeleton width={18} height={18} radius="4px" />
          <Skeleton variant="text" width={115} height={18} />
        </div>
        <div className="settings-card-body">
          <div className="settings-row">
            <div style={{ flex: 1 }}>
              <Skeleton variant="text" width={130} height={14} style={{ marginBottom: "6px" }} />
              <Skeleton variant="text" width={200} height={12} />
            </div>
            <Skeleton variant="pill" width={54} height={28} />
          </div>
          <Skeleton width="100%" height={10} radius="999px" style={{ margin: "10px 0" }} />
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <Skeleton variant="text" width={64} height={11} />
            <Skeleton variant="text" width={76} height={11} />
            <Skeleton variant="text" width={58} height={11} />
          </div>
        </div>
      </div>

      {/* Export */}
      <div className="card card-static">
        <div className="settings-card-header">
          <Skeleton width={18} height={18} radius="4px" />
          <Skeleton variant="text" width={100} height={18} />
        </div>
        <div className="settings-card-body">
          <div className="export-buttons">
            <Skeleton variant="button" height={44} style={{ flex: 1, minWidth: "160px" }} />
            <Skeleton variant="button" height={44} style={{ flex: 1, minWidth: "160px" }} />
          </div>
        </div>
      </div>
    </div>
  );
}

export function PageRouteSkeleton({ route = "/" }) {
  return (
    <div className="page-container" aria-busy="true" aria-label="Loading workspace">
      <div className="page-header-row">
        <div className="page-header-copy">
          <Skeleton variant="text" width={130} height={12} style={{ marginBottom: "10px" }} />
          <Skeleton variant="text" width="min(320px, 75%)" height={34} style={{ marginBottom: "8px" }} />
          <Skeleton variant="text" width="min(420px, 90%)" height={15} />
        </div>
        <div className="page-header-actions">
          <Skeleton width={160} height={44} />
        </div>
      </div>

      {route.startsWith("/expenses") ? (
        <>
          <div className="card card-static" style={{ marginBottom: "24px" }}>
            <div className="expense-controls-grid">
              <Skeleton height={52} />
              <Skeleton height={52} />
              <Skeleton height={52} />
            </div>
            <Skeleton height={46} style={{ marginTop: "16px" }} />
          </div>
          <div className="card card-static">
            <ExpenseListSkeleton rows={6} showCheckbox showActions />
          </div>
        </>
      ) : route.startsWith("/reports") ? (
        <>
          <div className="stats-grid">
            <Skeleton height={116} radius="var(--radius-lg)" />
            <Skeleton height={116} radius="var(--radius-lg)" />
            <Skeleton height={116} radius="var(--radius-lg)" />
          </div>
          <div className="card card-static" style={{ marginBottom: "var(--space-4)" }}>
            <MoneyAnalyzerSkeleton />
          </div>
          <div className="card card-static chart-main-card">
            <ForecastChartSkeleton style={{ height: "320px" }} />
          </div>
        </>
      ) : route.startsWith("/settings") ? (
        <SettingsGridSkeleton />
      ) : (
        <>
          <TelemetryStripSkeleton />
          <div className="dashboard-intel-grid">
            <div className="card card-static">
              <ForecastChartSkeleton />
            </div>
            <div className="card card-static">
              <ExecutiveBriefSkeleton />
            </div>
          </div>
          <div className="card card-static variance-matrix-card">
            <CategoryVarianceSkeleton />
          </div>
        </>
      )}
    </div>
  );
}

export default Skeleton;
