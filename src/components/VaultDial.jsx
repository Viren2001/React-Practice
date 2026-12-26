import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

const SIZE = 440;
const C = SIZE / 2;
const BAR_START = 124;
const BAR_ROOM = 58;
const BUDGET_R = 111;
const BUDGET_LENGTH = 2 * Math.PI * BUDGET_R;
const DRAG_THRESHOLD = 3; // degrees; less than this is a tap

const mod = (n, m) => ((n % m) + m) % m;
const shortest = (degrees) => mod(degrees + 180, 360) - 180;

/** Degrees clockwise from the top of the element to the pointer. */
const pointerAngle = (event, element) => {
  const box = element.getBoundingClientRect();
  const dx = event.clientX - (box.left + box.width / 2);
  const dy = event.clientY - (box.top + box.height / 2);
  return (Math.atan2(dy, dx) * 180) / Math.PI + 90;
};

/**
 * The vault dial as a control: one stop per day (or week, or month), a bar as long as what was
 * spent, and the inner ring filling with the budget. Turn it, tap a stop, or use the arrow keys.
 */
export default function VaultDial({ slots, selected, onSelect, usedPct = null, currency, unit = "day", restLabel }) {
  const step = 360 / slots.length;
  const nowIndex = slots.findIndex((s) => s.isNow);
  const restIndex = nowIndex >= 0 ? nowIndex : 0;
  const [rotation, setRotation] = useState(-restIndex * step);
  const [isDragging, setIsDragging] = useState(false);
  const drag = useRef(null);

  const max = Math.max(...slots.map((s) => s.total), 1);
  const active = selected === null ? null : slots[selected];
  const markEvery = slots.length > 13 ? 5 : 1;

  const turnTo = (index) => {
    const next = mod(index, slots.length);
    setRotation((current) => current + shortest(-next * step - current));
    onSelect(next);
  };
  const clear = () => {
    setRotation((current) => current + shortest(-restIndex * step - current));
    onSelect(null);
  };
  const move = (by) => turnTo(selected === null ? restIndex + (by < 0 ? by : 0) : selected + by);

  const onPointerDown = (event) => {
    if (event.button > 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { last: pointerAngle(event, event.currentTarget), rotation, travelled: 0, index: selected };
  };
  const onPointerMove = (event) => {
    const state = drag.current;
    if (!state) return;
    const angle = pointerAngle(event, event.currentTarget);
    const delta = shortest(angle - state.last);
    state.last = angle;
    state.travelled += Math.abs(delta);
    state.rotation += delta;
    if (state.travelled < DRAG_THRESHOLD) return;
    setIsDragging(true);
    setRotation(state.rotation);
    const index = mod(Math.round(-state.rotation / step), slots.length);
    if (index !== state.index) {
      state.index = index;
      navigator.vibrate?.(4);
      onSelect(index);
    }
  };
  const onPointerUp = (event) => {
    const state = drag.current;
    drag.current = null;
    setIsDragging(false);
    if (!state) return;
    if (state.travelled < DRAG_THRESHOLD) {
      if (event.type === "pointerup") turnTo(Math.round((state.last - rotation) / step));
    } else {
      setRotation(Math.round(state.rotation / step) * step);
    }
  };

  const onKeyDown = (event) => {
    const actions = {
      ArrowRight: () => move(1),
      ArrowUp: () => move(1),
      ArrowLeft: () => move(-1),
      ArrowDown: () => move(-1),
      Home: () => turnTo(0),
      End: () => turnTo(slots.length - 1),
      Escape: clear,
    };
    if (!actions[event.key]) return;
    event.preventDefault();
    actions[event.key]();
  };

  const describe = (slot) =>
    `${slot.label}: ${currency}${slot.total.toLocaleString()} in ${slot.entries.length} ${slot.entries.length === 1 ? "entry" : "entries"}`;

  return (
    <div className="vd">
      <div className="vd-stage">
        <svg
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          className={`vd-svg${isDragging ? " is-dragging" : ""}`}
          role="slider"
          tabIndex={0}
          aria-label={`Spending dial, one stop per ${unit}`}
          aria-valuemin={1}
          aria-valuemax={slots.length}
          aria-valuenow={(selected ?? restIndex) + 1}
          aria-valuetext={active ? describe(active) : restLabel}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onKeyDown={onKeyDown}
        >
          <circle cx={C} cy={C} r={C - 4} className="vd-face" />
          <g className="vd-ring" style={{ transform: `rotate(${rotation}deg)` }}>
            {slots.map((slot, i) => {
              const length = slot.total > 0 ? 8 + Math.sqrt(slot.total / max) * (BAR_ROOM - 8) : 3;
              const state = i === selected ? " is-active" : slot.isFuture ? " is-future" : slot.total > 0 ? "" : " is-empty";
              return (
                <g key={slot.key} transform={`rotate(${i * step} ${C} ${C})`}>
                  <line
                    x1={C}
                    x2={C}
                    y1={C - BAR_START}
                    y2={C - BAR_START - length}
                    className={`vd-bar${state}`}
                    style={{ "--i": i }}
                    strokeWidth={slots.length > 13 ? 9 : 20}
                  />
                  {(i === selected || (mod(i + 1, markEvery) === 0 && Math.abs(i - (selected ?? -9)) > 1)) && (
                    <text x={C} y={28} className={`vd-mark${i === selected ? " is-active" : ""}`}>{slot.mark}</text>
                  )}
                </g>
              );
            })}
          </g>
          <circle cx={C} cy={C} r={BUDGET_R} className="vd-budget-track" />
          {usedPct !== null && (
            <circle
              cx={C}
              cy={C}
              r={BUDGET_R}
              className="vd-budget"
              strokeDasharray={BUDGET_LENGTH}
              style={{ strokeDashoffset: BUDGET_LENGTH * (1 - Math.min(1, usedPct / 100)) }}
              transform={`rotate(-90 ${C} ${C})`}
            />
          )}
          <path d={`M${C - 9} 0H${C + 9}L${C} 14Z`} className="vd-pointer" />
        </svg>

        <button type="button" className="vd-door" onClick={active ? clear : () => turnTo(restIndex)}>
          <span className="vd-door-big font-mono-num">
            {active ? active.big : usedPct !== null ? usedPct > 999 ? "999%+" : `${Math.round(usedPct)}%` : "Open"}
          </span>
          <span className="vd-door-small">
            {active ? active.small : usedPct !== null ? "of budget used" : `one ${unit}`}
          </span>
        </button>
      </div>

      <div className="vd-controls">
        <button type="button" className="vd-step" onClick={() => move(-1)} aria-label={`Previous ${unit}`}>
          <ChevronLeft size={18} aria-hidden="true" />
        </button>
        <button type="button" className="vd-reset" onClick={clear} disabled={!active}>
          {active ? "Show everything" : "Turn the dial"}
        </button>
        <button type="button" className="vd-step" onClick={() => move(1)} aria-label={`Next ${unit}`}>
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
