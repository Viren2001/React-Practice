/** One lock wheel: the current value, with the values either side of it as buttons that turn it. */
function Wheel({ label, value, previous, next, onChange }) {
  const side = (option, direction) =>
    option ? (
      <button type="button" className="cb-side" onClick={() => onChange(option.value)} aria-label={`Set ${label.toLowerCase()} to ${option.text}`}>
        {option.text}
      </button>
    ) : (
      <span className="cb-side" aria-hidden="true" data-end={direction} />
    );

  return (
    <div className="cb-wheel">
      <span className="cb-label">{label}</span>
      <div className="cb-drum">
        {side(previous, "start")}
        <output className="cb-value font-mono-num" key={value} style={{ "--chars": value.length }}>
          {value}
        </output>
        {side(next, "end")}
      </div>
    </div>
  );
}

/** Builds the wheel's neighbours from a list of options. A looping wheel never runs out. */
function pick(options, value, loops) {
  const index = options.findIndex((o) => o.value === value);
  const at = (i) => (loops ? options[(i + options.length) % options.length] : options[i]);
  return { previous: index < 0 ? options[0] : at(index - 1), next: index < 0 ? options[1] : at(index + 1) };
}

const CURRENCIES = ["₹", "$", "€", "£", "¥"].map((value) => ({ value, text: value }));
const ALERTS = [50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100].map((value) => ({ value, text: `${value}%` }));
const BUDGET_STEP = 1000;

/** Settings at a glance as a combination lock. Turning a wheel changes the setting. */
export default function Combination({ budget, setBudget, alertThreshold, setAlertThreshold, currency, setCurrency, isDarkMode, toggleTheme }) {
  const amount = Number(budget) || 0;
  const text = (value) => `${currency}${value.toLocaleString()}`;
  const lower = Math.max(0, Math.ceil(amount / BUDGET_STEP) * BUDGET_STEP - BUDGET_STEP);
  const higher = Math.floor(amount / BUDGET_STEP) * BUDGET_STEP + BUDGET_STEP;
  const otherTheme = { value: !isDarkMode, text: isDarkMode ? "Light" : "Dark" };

  return (
    <section className="cb" aria-label="Your main settings">
      <Wheel
        label="Monthly budget"
        value={amount > 0 ? text(amount) : "Not set"}
        previous={amount > 0 ? { value: lower, text: text(lower) } : null}
        next={{ value: higher, text: text(higher) }}
        onChange={setBudget}
      />
      <Wheel label="Alert level" value={`${alertThreshold}%`} {...pick(ALERTS, Number(alertThreshold), false)} onChange={setAlertThreshold} />
      <Wheel label="Currency" value={currency} {...pick(CURRENCIES, currency, true)} onChange={setCurrency} />
      <Wheel label="Theme" value={isDarkMode ? "Dark" : "Light"} previous={otherTheme} next={otherTheme} onChange={toggleTheme} />
    </section>
  );
}
