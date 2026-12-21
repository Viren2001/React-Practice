import { DIAL, LAYOUTS, LETTERS } from "./wordmarkGeometry";

const TICKS = Array.from({ length: 48 }, (_, i) => i * 7.5);

function Dial() {
  const { x, y, outer, hole, door } = DIAL;
  return (
    <g className="lp-letter" data-letter="O">
      <circle cx={x} cy={y} r={outer} className="lp-wm-fill" />
      <g data-dial-spin>
        {TICKS.map((angle, i) => (
          <line
            key={angle}
            x1={x}
            x2={x}
            y1={y - outer + 9}
            y2={y - outer + (i % 4 === 0 ? 25 : 17)}
            transform={`rotate(${angle} ${x} ${y})`}
            className="lp-wm-tick"
          />
        ))}
      </g>
      <circle cx={x} cy={y} r={hole} className="lp-wm-hole" />
      <g data-dial-door>
        <circle cx={x} cy={y} r={door} className="lp-wm-door" />
        <g data-dial-spin>
          {[0, 120, 240].map((angle) => (
            <g key={angle} transform={`rotate(${angle} ${x} ${y})`}>
              <line x1={x} y1={y} x2={x} y2={y - 30} className="lp-wm-spoke" />
              <circle cx={x} cy={y - 32} r="6.5" className="lp-wm-knob" />
            </g>
          ))}
          <circle cx={x} cy={y} r="11" className="lp-wm-knob" />
        </g>
      </g>
    </g>
  );
}

const renderLetter = ({ id, x, d }) =>
  id === "O" ? (
    <Dial key={id} />
  ) : (
    <g key={id} transform={`translate(${x} 0)`}>
      <path d={d} fillRule="evenodd" className="lp-wm-fill lp-letter" data-letter={id} />
    </g>
  );

export default function Wordmark({ stacked = false, className = "" }) {
  const box = LAYOUTS[stacked ? "stacked" : "wide"];
  return (
    <svg
      className={`lp-wordmark ${className}`}
      viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`}
      role="img"
      aria-label="ExoVault"
    >
      <g data-camera>
        <g>{LETTERS.slice(0, 3).map(renderLetter)}</g>
        <g transform={box.second || undefined}>{LETTERS.slice(3).map(renderLetter)}</g>
      </g>
    </svg>
  );
}

/** The dial alone, used as the small logo in the navigation. */
export function DialMark() {
  return (
    <svg viewBox="0 0 40 40" className="lp-dialmark" aria-hidden="true">
      <circle cx="20" cy="20" r="20" fill="currentColor" />
      <g data-nav-dial>
        <circle cx="20" cy="20" r="10" className="lp-wm-door" />
        <path d="M20 20V13M20 20L26 23.5M20 20L14 23.5" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
      </g>
    </svg>
  );
}
