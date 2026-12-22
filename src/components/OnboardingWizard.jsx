import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Loader2,
  Plus,
  X,
  Wallet,
  PieChart,
  RefreshCw,
  Sparkles,
  PartyPopper,
} from "lucide-react";
import { getCategoryIcon } from "../utils/categoryIcons";
import { DURATION, EASE } from "../utils/motionPresets";
import "../styles/Onboarding.css";

const CURRENCIES = [
  { symbol: "₹", code: "INR" },
  { symbol: "$", code: "USD" },
  { symbol: "€", code: "EUR" },
  { symbol: "£", code: "GBP" },
  { symbol: "¥", code: "JPY" },
];

const STEPS = ["Welcome", "Money", "Categories", "Done"];
const MAX_CUSTOM_CATEGORIES = 12;
const MAX_CATEGORY_LENGTH = 32;

const HIGHLIGHTS = [
  { icon: <Wallet size={18} />, title: "Track every expense", text: "Log spending and income in seconds, on any device." },
  { icon: <PieChart size={18} />, title: "See where it goes", text: "Charts and category breakdowns for any month or year." },
  { icon: <RefreshCw size={18} />, title: "Bills on autopilot", text: "Mark rent or subscriptions as monthly and they add themselves." },
];

/**
 * First-run setup for a brand-new account: currency, monthly budget and extra categories.
 * Every choice can be changed later in Settings, so each step can be skipped.
 */
export default function OnboardingWizard({ email = "", defaultCategories = [], onFinish }) {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [currency, setCurrency] = useState("₹");
  const [budget, setBudget] = useState("");
  const [budgetError, setBudgetError] = useState("");
  const [customCategories, setCustomCategories] = useState([]);
  const [newCategory, setNewCategory] = useState("");
  const [categoryError, setCategoryError] = useState("");
  const [savingAction, setSavingAction] = useState(null); // null | "skip" | "expense" | "dashboard"
  const headingRef = useRef(null);

  // "asha.verma@…" greets "Asha"; anything without letters gets no name rather than a strange one.
  const localPart = email.split("@")[0].split(/[._+\-\d]/).find(Boolean) || "";
  const firstName = localPart ? localPart.charAt(0).toUpperCase() + localPart.slice(1).toLowerCase() : "";

  // Move focus to each step's heading so keyboard and screen-reader users follow along.
  useEffect(() => {
    headingRef.current?.focus();
  }, [step]);

  // Keep the page behind still while the setup is open.
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  const save = async (action, destination) => {
    setSavingAction(action);
    const ok = await onFinish({
      currency,
      monthlyBudget: Number(budget) > 0 ? Number(budget) : 0,
      categories: [...defaultCategories, ...customCategories],
    });
    if (!ok) {
      setSavingAction(null);
      return;
    }
    if (destination) navigate(destination);
  };

  const validateBudget = () => {
    if (budget === "") return true;
    const value = Number(budget);
    if (Number.isNaN(value) || value < 0) {
      setBudgetError("Enter a number of zero or more, or leave it empty.");
      return false;
    }
    if (value > 1000000000000) {
      setBudgetError("That number is too large.");
      return false;
    }
    return true;
  };

  const goNext = () => {
    if (step === 1 && !validateBudget()) return;
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };

  const goBack = () => setStep((s) => Math.max(s - 1, 0));

  const addCategory = () => {
    const trimmed = newCategory.trim();
    if (!trimmed) {
      setCategoryError("Type a category name first.");
      return;
    }
    if (trimmed.length > MAX_CATEGORY_LENGTH) {
      setCategoryError(`Keep it under ${MAX_CATEGORY_LENGTH} characters.`);
      return;
    }
    const all = [...defaultCategories, ...customCategories];
    if (all.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
      setCategoryError(`"${trimmed}" is already in your list.`);
      return;
    }
    if (customCategories.length >= MAX_CUSTOM_CATEGORIES) {
      setCategoryError("That is plenty for now. You can add more later in Settings.");
      return;
    }
    setCustomCategories((prev) => [...prev, trimmed]);
    setNewCategory("");
    setCategoryError("");
  };

  const isSaving = savingAction !== null;
  const isLastStep = step === STEPS.length - 1;

  return (
    <div className="onboarding-overlay" role="dialog" aria-modal="true" aria-labelledby="onboarding-title">
      <motion.div
        className="onboarding-card"
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: DURATION.slow, ease: EASE.out }}
      >
        <div className="onboarding-top">
          <ol className="onboarding-progress" aria-label={`Step ${step + 1} of ${STEPS.length}`}>
            {STEPS.map((label, index) => (
              <li
                key={label}
                className={`onboarding-progress-step${index === step ? " current" : ""}${index < step ? " done" : ""}`}
                aria-current={index === step ? "step" : undefined}
              >
                <span className="onboarding-progress-dot" aria-hidden="true">
                  {index < step ? <Check size={12} /> : index + 1}
                </span>
                <span className="onboarding-progress-label">{label}</span>
              </li>
            ))}
          </ol>
          {!isLastStep && (
            <button
              type="button"
              className="onboarding-skip"
              onClick={() => save("skip")}
              disabled={isSaving}
            >
              {savingAction === "skip" ? "Saving..." : "Skip setup"}
            </button>
          )}
        </div>

        <div className="onboarding-body">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: DURATION.fast, ease: EASE.out }}
            >
              {step === 0 && (
                <>
                  <div className="onboarding-badge" aria-hidden="true">
                    <Sparkles size={20} />
                  </div>
                  <h2 id="onboarding-title" ref={headingRef} tabIndex={-1} className="onboarding-title">
                    Welcome{firstName ? `, ${firstName}` : ""}!
                  </h2>
                  <p className="onboarding-text">
                    Let&apos;s set up your vault in under a minute. You can change everything later in Settings.
                  </p>
                  <ul className="onboarding-highlights">
                    {HIGHLIGHTS.map(({ icon, title, text }) => (
                      <li key={title}>
                        <span className="onboarding-highlight-icon" aria-hidden="true">
                          {icon}
                        </span>
                        <span>
                          <strong>{title}</strong>
                          <span>{text}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </>
              )}

              {step === 1 && (
                <>
                  <h2 id="onboarding-title" ref={headingRef} tabIndex={-1} className="onboarding-title">
                    Your money basics
                  </h2>
                  <p className="onboarding-text">Pick the currency you spend in and, if you like, a monthly budget.</p>

                  <fieldset className="onboarding-field">
                    <legend>Currency</legend>
                    <div className="onboarding-currency-grid">
                      {CURRENCIES.map(({ symbol, code }) => (
                        <button
                          key={code}
                          type="button"
                          className={`onboarding-currency${currency === symbol ? " active" : ""}`}
                          onClick={() => setCurrency(symbol)}
                          aria-pressed={currency === symbol}
                        >
                          <span className="onboarding-currency-symbol">{symbol}</span>
                          <span className="onboarding-currency-code">{code}</span>
                        </button>
                      ))}
                    </div>
                  </fieldset>

                  <div className="onboarding-field">
                    <label htmlFor="onboarding-budget">
                      Monthly budget <span className="onboarding-optional">optional</span>
                    </label>
                    <div className="onboarding-input-prefix">
                      <span aria-hidden="true">{currency}</span>
                      <input
                        id="onboarding-budget"
                        type="number"
                        inputMode="decimal"
                        min="0"
                        placeholder="e.g. 30000"
                        value={budget}
                        aria-invalid={Boolean(budgetError)}
                        aria-describedby="onboarding-budget-help"
                        onChange={(e) => {
                          setBudget(e.target.value);
                          setBudgetError("");
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            goNext();
                          }
                        }}
                      />
                    </div>
                    <p id="onboarding-budget-help" className={budgetError ? "field-error" : "onboarding-help"}>
                      {budgetError || "We use this to warn you before you overspend. Leave it empty to skip."}
                    </p>
                  </div>
                </>
              )}

              {step === 2 && (
                <>
                  <h2 id="onboarding-title" ref={headingRef} tabIndex={-1} className="onboarding-title">
                    Your categories
                  </h2>
                  <p className="onboarding-text">
                    These are ready to use. Add anything else you spend on regularly, like Pets or Travel.
                  </p>

                  <ul className="onboarding-chips" aria-label="Your categories">
                    {defaultCategories.map((cat) => (
                      <li key={cat} className="onboarding-chip">
                        <span aria-hidden="true">{getCategoryIcon(cat)}</span>
                        <span>{cat}</span>
                      </li>
                    ))}
                    {customCategories.map((cat) => (
                      <li key={cat} className="onboarding-chip custom">
                        <span aria-hidden="true">{getCategoryIcon(cat)}</span>
                        <span>{cat}</span>
                        <button
                          type="button"
                          className="onboarding-chip-remove"
                          onClick={() => setCustomCategories((prev) => prev.filter((c) => c !== cat))}
                          aria-label={`Remove ${cat}`}
                        >
                          <X size={13} />
                        </button>
                      </li>
                    ))}
                  </ul>

                  <div className="onboarding-field">
                    <label htmlFor="onboarding-new-category">
                      Add a category <span className="onboarding-optional">optional</span>
                    </label>
                    <div className="onboarding-add-row">
                      <input
                        id="onboarding-new-category"
                        type="text"
                        maxLength={MAX_CATEGORY_LENGTH + 10}
                        placeholder="e.g. Pets"
                        value={newCategory}
                        aria-invalid={Boolean(categoryError)}
                        aria-describedby={categoryError ? "onboarding-category-err" : undefined}
                        onChange={(e) => {
                          setNewCategory(e.target.value);
                          setCategoryError("");
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            addCategory();
                          }
                        }}
                      />
                      <button type="button" className="btn-secondary" onClick={addCategory}>
                        <Plus size={16} aria-hidden="true" />
                        <span>Add</span>
                      </button>
                    </div>
                    {categoryError && (
                      <p id="onboarding-category-err" className="field-error" role="alert">
                        {categoryError}
                      </p>
                    )}
                  </div>
                </>
              )}

              {step === 3 && (
                <>
                  <div className="onboarding-badge success" aria-hidden="true">
                    <PartyPopper size={20} />
                  </div>
                  <h2 id="onboarding-title" ref={headingRef} tabIndex={-1} className="onboarding-title">
                    You&apos;re all set
                  </h2>
                  <p className="onboarding-text">Here is your setup. Everything can be changed later in Settings.</p>
                  <dl className="onboarding-summary">
                    <div>
                      <dt>Currency</dt>
                      <dd>
                        {currency} {CURRENCIES.find((c) => c.symbol === currency)?.code}
                      </dd>
                    </div>
                    <div>
                      <dt>Monthly budget</dt>
                      <dd>{Number(budget) > 0 ? `${currency}${Number(budget).toLocaleString()}` : "Not set"}</dd>
                    </div>
                    <div>
                      <dt>Categories</dt>
                      <dd>
                        {defaultCategories.length + customCategories.length}
                        {customCategories.length > 0 ? ` (${customCategories.length} of your own)` : ""}
                      </dd>
                    </div>
                  </dl>
                  <p className="onboarding-text">The best next step is logging something you spent today.</p>
                </>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        <div className={`onboarding-actions${isLastStep ? " final" : ""}`}>
          {isLastStep ? (
            <>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => save("dashboard", "/")}
                disabled={isSaving}
              >
                {savingAction === "dashboard" ? (
                  <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                ) : null}
                <span>Go to dashboard</span>
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => save("expense", "/expenses?new=expense")}
                disabled={isSaving}
              >
                {savingAction === "expense" ? (
                  <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                ) : (
                  <Plus size={16} aria-hidden="true" />
                )}
                <span>Add my first expense</span>
              </button>
            </>
          ) : (
            <>
              {step > 0 ? (
                <button type="button" className="btn-secondary" onClick={goBack} disabled={isSaving}>
                  <ArrowLeft size={16} aria-hidden="true" />
                  <span>Back</span>
                </button>
              ) : (
                <span aria-hidden="true" />
              )}
              <button type="button" className="btn-primary" onClick={goNext} disabled={isSaving}>
                <span>{step === 0 ? "Let's start" : "Continue"}</span>
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
}
