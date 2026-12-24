import React, { useState, useRef, useEffect, useLayoutEffect, useId } from "react";
import { ChevronLeft, ChevronRight, ChevronDown, Calendar, Globe, Clock, Layers } from "lucide-react";
import { formatPeriodLabel } from "../utils/dateUtils";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const QUARTERS = ["Q1", "Q2", "Q3", "Q4"];
const SCREEN_MARGIN = 12;

const MonthSelector = ({ value, onChange, label, options = [] }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const dialogId = useId();
  const labelId = useId();

  const isAll = value === "All";
  const parts = !isAll && value ? value.split("-") : [];
  const currentYear = parts.length > 0 && !isNaN(Number(parts[0])) ? Number(parts[0]) : new Date().getFullYear();

  let initialType = "year";
  if (!isAll && parts.length === 2) {
    initialType = parts[1].startsWith("Q") ? "quarter" : "month";
  }

  const [viewYear, setViewYear] = useState(currentYear);
  const [viewType, setViewType] = useState(isAll ? "month" : initialType);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && isOpen) {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  // The menu can be wider than its button, so slide it left when it would run off the screen.
  useLayoutEffect(() => {
    if (!isOpen) return undefined;
    const keepOnScreen = () => {
      const menu = menuRef.current;
      const container = dropdownRef.current;
      if (!menu || !container) return;
      const start = container.getBoundingClientRect().left;
      const maxStart = document.documentElement.clientWidth - SCREEN_MARGIN - menu.offsetWidth;
      menu.style.left = `${Math.min(0, Math.max(SCREEN_MARGIN, maxStart) - start)}px`;
    };
    keepOnScreen();
    window.addEventListener("resize", keepOnScreen);
    return () => window.removeEventListener("resize", keepOnScreen);
  }, [isOpen]);

  const handleSelect = (newValue) => {
    onChange(newValue);
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  const currentLabelText = formatPeriodLabel(value);

  return (
    <div className="month-selector-container" ref={dropdownRef}>
      {label && (
        <label id={labelId} className="card-label">
          {label}
        </label>
      )}
      <button
        ref={triggerRef}
        type="button"
        aria-labelledby={label ? labelId : undefined}
        aria-label={!label ? `Selected period: ${currentLabelText}` : undefined}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-controls={dialogId}
        className={`month-selector-trigger ${isOpen ? "active" : ""}`}
        onClick={() => setIsOpen(!isOpen)}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "12px", minWidth: 0 }}>
          <div className="month-icon-box" aria-hidden="true">
            {isAll ? (
              <Globe size={17} />
            ) : viewType === "year" ? (
              <Clock size={17} />
            ) : viewType === "quarter" ? (
              <Layers size={17} />
            ) : (
              <Calendar size={17} />
            )}
          </div>
          <div style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
            <span style={{ fontSize: "14px", fontWeight: 700, color: "var(--text-main)" }}>
              {currentLabelText}
            </span>
            <span style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: 600 }}>
              Active period
            </span>
          </div>
        </div>
        <ChevronDown
          size={18}
          className={`chevron ${isOpen ? "rotated" : ""}`}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <div ref={menuRef} id={dialogId} role="dialog" aria-label="Choose reporting period" className="month-selector-menu">
          <div className="month-selector-tabs" role="tablist" aria-label="Period granularity">
            {["month", "quarter", "year"].map((type) => (
              <button
                key={type}
                type="button"
                role="tab"
                aria-selected={viewType === type}
                onClick={() => setViewType(type)}
                className={`month-tab-btn ${viewType === type ? "active" : ""}`}
              >
                {type}
              </button>
            ))}
          </div>

          <div className="month-selector-header">
            <button
              type="button"
              className="year-nav-btn"
              onClick={() => setViewYear(viewYear - 1)}
              aria-label="Previous year"
            >
              <ChevronLeft size={18} />
            </button>
            <span className="font-mono-num" style={{ fontSize: "15px", fontWeight: 700 }}>
              {viewYear}
            </span>
            <button
              type="button"
              className="year-nav-btn"
              onClick={() => setViewYear(viewYear + 1)}
              aria-label="Next year"
            >
              <ChevronRight size={18} />
            </button>
          </div>

          <div
            className="months-grid"
            style={{
              gridTemplateColumns:
                viewType === "month" ? "repeat(3, 1fr)" : viewType === "quarter" ? "repeat(2, 1fr)" : "1fr",
            }}
          >
            {viewType === "month" &&
              MONTHS.map((m, index) => {
                const formattedMonth = String(index + 1).padStart(2, "0");
                const isSelected = value === `${viewYear}-${formattedMonth}`;
                return (
                  <button
                    key={m}
                    type="button"
                    className={`month-choice-btn ${isSelected ? "selected" : ""}`}
                    onClick={() => handleSelect(`${viewYear}-${formattedMonth}`)}
                  >
                    {m.slice(0, 3)}
                  </button>
                );
              })}

            {viewType === "quarter" &&
              QUARTERS.map((q) => {
                const isSelected = value === `${viewYear}-${q}`;
                return (
                  <button
                    key={q}
                    type="button"
                    className={`month-choice-btn ${isSelected ? "selected" : ""}`}
                    onClick={() => handleSelect(`${viewYear}-${q}`)}
                  >
                    {q}
                  </button>
                );
              })}

            {viewType === "year" && (
              <button
                type="button"
                className={`month-choice-btn ${value === `${viewYear}` ? "selected" : ""}`}
                style={{ gridColumn: "1 / -1" }}
                onClick={() => handleSelect(`${viewYear}`)}
              >
                Full year {viewYear}
              </button>
            )}
          </div>

          {options.some((opt) => opt.value === "All") && (
            <button
              type="button"
              onClick={() => handleSelect("All")}
              className={`month-choice-btn ${isAll ? "selected" : ""}`}
              style={{ marginTop: "12px", width: "100%" }}
            >
              <Globe size={15} aria-hidden="true" />
              <span>Full history</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default MonthSelector;
