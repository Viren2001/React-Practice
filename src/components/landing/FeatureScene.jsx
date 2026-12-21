const GAUGE_TICKS = Array.from({ length: 41 }, (_, i) => i);
const SCORE = 78;

const CAPS = [
  { name: "Food", used: 72 },
  { name: "Bills", used: 88 },
  { name: "Work", used: 41 },
  { name: "Other", used: 35 },
  { name: "Health", used: 22 },
];

const REPEATS = { 1: "Rent", 5: "Internet", 18: "Gym" };

const WEEK = [
  ["Mon", 34], ["Tue", 28], ["Wed", 41], ["Thu", 37], ["Fri", 68], ["Sat", 100], ["Sun", 59],
];

const CSV_ROWS = [
  "Name,Amount,Category,Date,Recurring",
  "Rent,14000.00,Housing,2026-12-01,Yes",
  "Groceries,1845.00,Food,2026-12-01,No",
  "Internet,1199.00,Bills,2026-12-05,Yes",
  "Metro,500.00,Transport,2026-12-06,No",
  "Pharmacy,385.00,Health,2026-12-08,No",
  "Coffee,450.00,Food,2026-12-09,No",
  "Movie,760.00,Entertainment,2026-12-12,No",
  "Electricity,2140.00,Bills,2026-12-14,No",
  "Cab home,320.00,Transport,2026-12-19,No",
];

function Gauge() {
  return (
    <div className="lp-viz lp-viz--gauge">
      <svg viewBox="0 0 400 220" aria-hidden="true">
        {GAUGE_TICKS.map((i) => (
          <line
            key={i}
            x1="200" y1="28" x2="200" y2="64"
            transform={`rotate(${-90 + (i * 180) / 40} 200 206)`}
            className={i <= (SCORE / 100) * 40 ? "is-on" : ""}
          />
        ))}
      </svg>
      <strong data-count={SCORE}>{SCORE}</strong>
    </div>
  );
}

function Caps() {
  return (
    <div className="lp-viz lp-viz--caps">
      <span className="lp-caps-line">Alert at 80%</span>
      {CAPS.map(({ name, used }) => (
        <div key={name} className="lp-cap">
          <div className="lp-cap-well">
            <i data-fill className={used >= 80 ? "is-over" : ""} style={{ height: `${used}%` }} />
          </div>
          <span>{name}</span>
        </div>
      ))}
    </div>
  );
}

function Calendar() {
  return (
    <div className="lp-viz lp-viz--calendar">
      {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => (
        <span key={day} className={REPEATS[day] ? "is-due" : ""} data-day={REPEATS[day] ? "due" : ""}>
          {REPEATS[day] || day}
        </span>
      ))}
    </div>
  );
}

function Weekdays() {
  return (
    <div className="lp-viz lp-viz--week">
      {WEEK.map(([day, value]) => (
        <div key={day} className={value === 100 ? "is-peak" : ""}>
          <span>{day}</span>
          <b><i data-grow style={{ width: `${value}%` }} /></b>
        </div>
      ))}
    </div>
  );
}

function Csv() {
  return (
    <div className="lp-viz lp-viz--csv">
      <pre>{CSV_ROWS.join("\n")}</pre>
    </div>
  );
}

const FEATURES = [
  {
    id: "score", tone: "pine", depth: 60, viz: <Gauge />,
    title: "One number for the whole month.",
    text: "A Money Health score from 0 to 100, worked out from your budget, daily pace, category spread and how regularly you log.",
  },
  {
    id: "caps", tone: "paper", depth: 150, viz: <Caps />,
    title: "A ceiling for every category.",
    text: "Cap food, bills or transport separately. Pick the warning level, anywhere from 50% to 100%, and see trouble while there is still time.",
  },
  {
    id: "repeat", tone: "copper", depth: 90, viz: <Calendar />,
    title: "Rent remembers itself.",
    text: "Mark a bill as recurring once. ExoVault adds it to each new month for you.",
  },
  {
    id: "week", tone: "paper", depth: 40, viz: <Weekdays />,
    title: "Meet your most expensive day.",
    text: "Reports show trends, category shares and which weekday quietly costs the most.",
  },
  {
    id: "csv", tone: "pine", depth: 130, viz: <Csv />,
    title: "Leave with everything.",
    text: "Export a month or your full history to CSV whenever you like. It is your data.",
  },
];

export default function FeatureScene() {
  return (
    <section className="lp-features" id="features" data-tone="ink">
      <div className="lp-track" aria-hidden="true">
        {[..."FEATURES"].map((letter, i) => <span key={i}>{letter}</span>)}
      </div>
      <h2 className="lp-h2 lp-features-title" data-lines>
        Set it once.<br />See it every day.
      </h2>
      <div className="lp-cards">
        {FEATURES.map(({ id, tone, depth, viz, title, text }) => (
          <article key={id} className={`lp-card lp-card--${id}`} data-depth={depth}>
            <h3>{title}</h3>
            <div className={`lp-panel lp-panel--${tone}`} data-panel role="img" aria-label={`Sample: ${title}`}>
              <div className="lp-panel-inner">{viz}</div>
            </div>
            <p>{text}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
