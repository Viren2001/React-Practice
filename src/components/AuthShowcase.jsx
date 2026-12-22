import { useEffect, useState } from "react";
import Wordmark from "./landing/Wordmark";

const WORDS = ["goes.", "hides.", "lands.", "grows."];

const ROWS = [
  { name: "Coffee", category: "Food", amount: 450 },
  { name: "Metro card", category: "Transport", amount: 500 },
  { name: "Groceries", category: "Food", amount: 1845 },
];

const COPY = {
  login: { label: "Welcome back", note: "Your entries are waiting where you left them." },
  signup: { label: "Free, and private to you", note: "Set a budget, log a coffee, and watch the month add up." },
};

/** One word at a time, sliding up out of a mask, like the landing page's changing words. */
function ChangingWord() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return undefined;
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % WORDS.length), 2200);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <span className="auth-word" aria-hidden="true">
      <span key={index} className="auth-word-current">
        {WORDS[index]}
      </span>
    </span>
  );
}

/** The dark half of the sign-in and sign-up pages. */
export default function AuthShowcase({ variant = "login" }) {
  const copy = COPY[variant] || COPY.login;
  const total = ROWS.reduce((sum, row) => sum + row.amount, 0);

  return (
    <aside className="auth-right ev-art" aria-label="About ExoVault">
      <div className="auth-show-top">
        <span className="auth-show-label">
          <i aria-hidden="true" />
          {copy.label}
        </span>
        <h2 className="auth-show-title">
          <span className="sr-only">Know where your money goes.</span>
          <span aria-hidden="true">
            Know where
            <br />
            your money <ChangingWord />
          </span>
        </h2>
        <p className="auth-show-note">{copy.note}</p>
      </div>

      <div className="auth-receipt" aria-hidden="true">
        {ROWS.map((row, i) => (
          <div className="auth-receipt-row" key={row.name} style={{ "--i": i }}>
            <span>
              {row.name} <em>{row.category}</em>
            </span>
            <strong>₹{row.amount.toLocaleString("en-IN")}</strong>
          </div>
        ))}
        <div className="auth-receipt-total" style={{ "--i": ROWS.length }}>
          <span>This month</span>
          <strong>₹{total.toLocaleString("en-IN")}</strong>
        </div>
      </div>

      <div className="auth-show-mark" aria-hidden="true">
        <Wordmark />
      </div>
    </aside>
  );
}
