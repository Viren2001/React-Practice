import { useState } from "react";
import { Plus } from "lucide-react";

const QUESTIONS = [
  ["Do I have to connect my bank?", "No. ExoVault never asks for bank credentials. You log what you spend, so nothing reaches into your accounts."],
  ["What does it cost?", "Nothing. Create an account with an email and password and start logging."],
  ["Who can see my entries?", "Only your account. Database rules tie every entry to the person who created it, and refuse everyone else."],
  ["Which currencies can I use?", "Rupee, dollar, euro, pound and yen. Pick one in Settings and it applies across the app."],
  ["Can I take my data out?", "Yes. Download the current period or your full history as a CSV file that opens in any spreadsheet."],
];

export default function Faq({ onToggle }) {
  const [open, setOpen] = useState(null);

  return (
    <ul className="lp-rows lp-faq">
      {QUESTIONS.map(([question, answer], i) => {
        const isOpen = open === i;
        return (
          <li key={question} className={isOpen ? "is-open" : ""}>
            <h3>
              <button
                type="button"
                id={`faq-q-${i}`}
                aria-expanded={isOpen}
                aria-controls={`faq-a-${i}`}
                onClick={() => setOpen(isOpen ? null : i)}
              >
                {question}
                <Plus size={20} aria-hidden="true" />
              </button>
            </h3>
            <div
              id={`faq-a-${i}`}
              role="region"
              aria-labelledby={`faq-q-${i}`}
              className="lp-faq-answer"
              inert={!isOpen}
              onTransitionEnd={(e) => e.target === e.currentTarget && onToggle?.()}
            >
              <div><p>{answer}</p></div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
