import React, { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useAuth } from "../contexts/AuthContext";
import { useTheme } from "../contexts/ThemeContext";
import {
  ArrowRight,
  Landmark,
  Sun,
  Moon,
  Menu,
  X,
  Gauge,
  ReceiptText,
  Repeat,
  SlidersHorizontal,
  Download,
  ShieldCheck,
  CheckCircle2,
  Search,
  BarChart3,
} from "lucide-react";
import StatsCounter from "../components/StatsCounter";
import MarqueeStrip from "../components/MarqueeStrip";
import "../styles/Landing.css";

const SAMPLE_LEDGER = [
  { name: "Blue Tokai Coffee", category: "Food", date: "Dec 05", amount: "340.00" },
  { name: "Metro Smart Card", category: "Transport", date: "Dec 04", amount: "500.00" },
  { name: "Fiber Internet", category: "Bills", date: "Dec 02", amount: "1,199.00", recurring: true },
  { name: "Fresh Mart Groceries", category: "Food", date: "Dec 01", amount: "1,845.00" },
];

export default function Landing() {
  const { currentUser } = useAuth();
  const { isDarkMode, toggleTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (currentUser) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="landing-container" id="top">
      {/* Sticky Navigation */}
      <div className="landing-nav-wrap">
        <nav className="landing-nav" aria-label="Landing navigation">
          <a href="#top" className="landing-brand">
            <div className="landing-brand-mark" aria-hidden="true">
              <Landmark size={18} />
            </div>
            <span className="landing-brand-name">ExoVault</span>
          </a>

          <div className="landing-nav-links">
            <a href="#features" className="landing-nav-link">Features</a>
            <a href="#ledger" className="landing-nav-link">Ledger</a>
            <a href="#workflow" className="landing-nav-link">Workflow</a>
            <Link to="/login" className="landing-nav-link">Sign in</Link>
          </div>

          <div className="landing-nav-actions">
            <button
              type="button"
              onClick={toggleTheme}
              className="landing-theme-btn"
              aria-label={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
            >
              {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            <Link to="/signup" className="landing-cta-link">
              <span>Start free</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>

            <button
              type="button"
              className="landing-mobile-menu-btn"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </nav>

        {mobileMenuOpen && (
          <div className="landing-mobile-drawer">
            <a href="#features" className="landing-nav-link" onClick={() => setMobileMenuOpen(false)}>
              Features
            </a>
            <a href="#ledger" className="landing-nav-link" onClick={() => setMobileMenuOpen(false)}>
              Ledger
            </a>
            <a href="#workflow" className="landing-nav-link" onClick={() => setMobileMenuOpen(false)}>
              Workflow
            </a>
            <Link to="/login" className="landing-nav-link" onClick={() => setMobileMenuOpen(false)}>
              Sign in
            </Link>
          </div>
        )}
      </div>

      {/* SECTION 1: ASYMMETRIC SPLIT HERO */}
      <section className="landing-section hero-split">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="editorial-eyebrow">
            <span className="editorial-eyebrow-line" aria-hidden="true" />
            <span>Personal Expense Ledger</span>
          </div>

          <h1 className="hero-h1">
            Know where your money goes. <em>Before the month ends.</em>
          </h1>

          <p className="hero-p">
            ExoVault replaces messy spreadsheets with a calm daily ledger, category budget ceilings, recurring entry automation, and clear spending reports—synced privately to your account.
          </p>

          <div className="hero-actions">
            <Link to="/signup" className="hero-primary-btn">
              <span>Open your free ledger</span>
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <Link to="/login" className="hero-secondary-btn">
              Sign in
            </Link>
          </div>

          <div className="hero-meta-note">
            <span className="hero-meta-item">
              <CheckCircle2 size={15} color="var(--primary)" aria-hidden="true" />
              No bank credentials required
            </span>
            <span className="hero-meta-item">
              <CheckCircle2 size={15} color="var(--primary)" aria-hidden="true" />
              Multi-currency (₹, $, €, £, ¥)
            </span>
            <span className="hero-meta-item">
              <CheckCircle2 size={15} color="var(--primary)" aria-hidden="true" />
              One-click CSV export
            </span>
          </div>
        </motion.div>

        {/* Live-styled Product Preview Card */}
        <motion.div
          className="hero-ledger-card"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          aria-label="Sample ExoVault monthly ledger view"
        >
          <div className="hero-ledger-top">
            <div>
              <div className="card-label" style={{ marginBottom: "4px" }}>December Spend</div>
              <div className="hero-ledger-amount">₹18,420</div>
              <div style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: "4px" }}>
                of ₹30,000 monthly target
              </div>
            </div>
            <span className="hero-ledger-badge">61% used · On pace</span>
          </div>

          <div className="progress-track" style={{ marginBottom: "18px" }}>
            <div
              className="progress-fill"
              style={{ transform: "scaleX(0.61)", backgroundColor: "var(--primary)" }}
            />
          </div>

          <div className="card-label" style={{ marginBottom: "8px" }}>Recent entries</div>
          <div className="hero-ledger-rows">
            {SAMPLE_LEDGER.map((row) => (
              <div key={row.name} className="hero-ledger-row">
                <div>
                  <div style={{ fontWeight: 700, color: "var(--text-main)" }}>{row.name}</div>
                  <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                    {row.category} · {row.date}
                    {row.recurring ? " · Recurring" : ""}
                  </div>
                </div>
                <div className="font-mono-num" style={{ fontWeight: 700, color: "var(--text-main)" }}>
                  -₹{row.amount}
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </section>

      <MarqueeStrip />
      <StatsCounter />

      {/* SECTION 2: ASYMMETRIC BENTO CAPABILITIES */}
      <section className="landing-section" id="features">
        <div className="section-head-split">
          <div>
            <div className="editorial-eyebrow">
              <span className="editorial-eyebrow-line" aria-hidden="true" />
              <span>Capabilities</span>
            </div>
            <h2 className="section-h2">Built around the weekly rhythm of real budgeting.</h2>
          </div>
          <p className="section-lead">
            Every view focuses on a concrete decision: how much room is left this week, which category is drifting, and what recurring bills are coming up.
          </p>
        </div>

        <div className="bento-features">
          <div className="bento-card bento-card-highlight bento-span-7">
            <div className="bento-icon" aria-hidden="true">
              <Gauge size={20} />
            </div>
            <h3>Money Health Gauge &amp; 5-Year Simulator</h3>
            <p>
              Calculates a live 0–100 score from your budget adherence, daily burn velocity, category concentration, and logging consistency—paired with a compounding simulator to test savings rate adjustments.
            </p>
          </div>

          <div className="bento-card bento-span-5">
            <div className="bento-icon" aria-hidden="true">
              <ReceiptText size={20} />
            </div>
            <h3>Receipt &amp; Natural-Language Entry</h3>
            <p>
              Upload a receipt image or type a plain sentence like “Spent 450 on coffee” to pre-fill merchant, amount, category, and date before saving.
            </p>
          </div>

          <div className="bento-card bento-span-4">
            <div className="bento-icon" aria-hidden="true">
              <Repeat size={20} />
            </div>
            <h3>Recurring Bills</h3>
            <p>
              Mark rent, internet, or subscriptions once and ExoVault generates the current month’s entry automatically.
            </p>
          </div>

          <div className="bento-card bento-span-4">
            <div className="bento-icon" aria-hidden="true">
              <SlidersHorizontal size={20} />
            </div>
            <h3>Custom Alert Thresholds</h3>
            <p>
              Set your warning level between 50% and 100% and assign per-category limits tailored to how you spend.
            </p>
          </div>

          <div className="bento-card bento-span-4">
            <div className="bento-icon" aria-hidden="true">
              <ShieldCheck size={20} />
            </div>
            <h3>Isolated User Storage</h3>
            <p>
              Every record is scoped to your Firebase Auth UID via Firestore security rules—no shared spreadsheets or bank scraping.
            </p>
          </div>
        </div>
      </section>

      {/* SECTION 3: LEDGER WALKTHROUGH */}
      <section className="landing-section" id="ledger">
        <div className="ledger-split">
          <div className="ledger-table-card">
            <div className="ledger-mock-row ledger-mock-head">
              <span>Merchant</span>
              <span>Category</span>
              <span>Amount</span>
            </div>
            <div className="ledger-mock-row">
              <span style={{ fontWeight: 700 }}>Airtel Broadband</span>
              <span style={{ color: "var(--text-muted)" }}>Bills</span>
              <span className="font-mono-num" style={{ fontWeight: 700 }}>-₹1,199.00</span>
            </div>
            <div className="ledger-mock-row">
              <span style={{ fontWeight: 700 }}>IndiGo Commute</span>
              <span style={{ color: "var(--text-muted)" }}>Transport</span>
              <span className="font-mono-num" style={{ fontWeight: 700 }}>-₹4,250.00</span>
            </div>
            <div className="ledger-mock-row">
              <span style={{ fontWeight: 700 }}>Whole Harvest Market</span>
              <span style={{ color: "var(--text-muted)" }}>Food</span>
              <span className="font-mono-num" style={{ fontWeight: 700 }}>-₹1,640.50</span>
            </div>
            <div className="ledger-mock-row">
              <span style={{ fontWeight: 700 }}>Apollo Pharmacy</span>
              <span style={{ color: "var(--text-muted)" }}>Health</span>
              <span className="font-mono-num" style={{ fontWeight: 700 }}>-₹385.00</span>
            </div>
          </div>

          <div>
            <div className="editorial-eyebrow">
              <span className="editorial-eyebrow-line" aria-hidden="true" />
              <span>Transaction Ledger</span>
            </div>
            <h2 className="section-h2" style={{ marginBottom: "var(--space-3)" }}>
              Filter by month, quarter, price range, or keyword.
            </h2>
            <p className="section-lead" style={{ marginBottom: "var(--space-4)" }}>
              Jump straight to the ledger with keyboard shortcuts (`N` to add, `/` to search), batch-delete duplicates, and export any filtered view to CSV.
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div style={{ display: "flex", gap: "12px", alignItems: "flex-start" }}>
                <Search size={18} color="var(--primary)" style={{ marginTop: "2px", flexShrink: 0 }} aria-hidden="true" />
                <div>
                  <div style={{ fontWeight: 700, fontSize: "14px" }}>Debounced search &amp; range filters</div>
                  <div style={{ fontSize: "13px", color: "var(--text-muted)" }}>Narrow down by min/max amount, custom date window, and sort order.</div>
                </div>
              </div>
              <div style={{ display: "flex", gap: "12px", alignItems: "flex-start" }}>
                <BarChart3 size={18} color="var(--primary)" style={{ marginTop: "2px", flexShrink: 0 }} aria-hidden="true" />
                <div>
                  <div style={{ fontWeight: 700, fontSize: "14px" }}>Weekday habit radar &amp; trend charts</div>
                  <div style={{ fontSize: "13px", color: "var(--text-muted)" }}>Spot which days of the week drive the most discretionary spending.</div>
                </div>
              </div>
              <div style={{ display: "flex", gap: "12px", alignItems: "flex-start" }}>
                <Download size={18} color="var(--primary)" style={{ marginTop: "2px", flexShrink: 0 }} aria-hidden="true" />
                <div>
                  <div style={{ fontWeight: 700, fontSize: "14px" }}>Clean CSV exports</div>
                  <div style={{ fontSize: "13px", color: "var(--text-muted)" }}>Download the active period or a full archive whenever you want a backup.</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4: WORKFLOW */}
      <section className="landing-section" id="workflow">
        <div className="workflow-split">
          <div>
            <div className="editorial-eyebrow">
              <span className="editorial-eyebrow-line" aria-hidden="true" />
              <span>How it works</span>
            </div>
            <h2 className="section-h2" style={{ marginBottom: "var(--space-2)" }}>
              Up and running in three steps.
            </h2>
            <p className="section-lead">
              No bank linking delays or onboarding questionnaires. Set your currency and monthly limit, then start logging.
            </p>
          </div>

          <div className="workflow-list">
            <div className="workflow-item">
              <div className="workflow-num">01</div>
              <div>
                <h3 style={{ fontSize: "16px", marginBottom: "4px" }}>Create your account</h3>
                <p style={{ fontSize: "14px", color: "var(--text-muted)" }}>
                  Sign up with email and password. Your ledger and settings sync across devices via Firebase.
                </p>
              </div>
            </div>
            <div className="workflow-item">
              <div className="workflow-num">02</div>
              <div>
                <h3 style={{ fontSize: "16px", marginBottom: "4px" }}>Set your budget &amp; alert threshold</h3>
                <p style={{ fontSize: "14px", color: "var(--text-muted)" }}>
                  Choose your currency (`₹`, `$`, `€`, `£`, `¥`), set a monthly cap, and optionally cap individual categories.
                </p>
              </div>
            </div>
            <div className="workflow-item">
              <div className="workflow-num">03</div>
              <div>
                <h3 style={{ fontSize: "16px", marginBottom: "4px" }}>Log daily &amp; review weekly</h3>
                <p style={{ fontSize: "14px", color: "var(--text-muted)" }}>
                  Auto-categorization suggests tags as you type, while the dashboard flags pacing changes early.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 5: CLOSING CTA */}
      <section className="landing-section" style={{ paddingTop: "var(--space-4)" }}>
        <div className="closing-banner">
          <div>
            <h2>Start tracking this month with clarity.</h2>
            <p>
              Free personal ledger with cloud sync, category budgets, and CSV export built in.
            </p>
          </div>
          <Link to="/signup" className="hero-primary-btn">
            <span>Create free account</span>
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="landing-footer">
        <div className="landing-footer-inner">
          <div className="landing-footer-grid">
            <div>
              <div className="landing-brand" style={{ marginBottom: "12px" }}>
                <div className="landing-brand-mark" aria-hidden="true">
                  <Landmark size={18} />
                </div>
                <span className="landing-brand-name">ExoVault</span>
              </div>
              <p style={{ fontSize: "14px", color: "var(--text-muted)", maxWidth: "36ch", lineHeight: 1.55 }}>
                Personal expense ledger, category budgeting, and spending analytics backed by Firebase.
              </p>
            </div>

            <div>
              <div className="card-label" style={{ marginBottom: "12px" }}>Explore</div>
              <ul className="landing-footer-links">
                <li><a href="#features">Features</a></li>
                <li><a href="#ledger">Transaction ledger</a></li>
                <li><a href="#workflow">Workflow</a></li>
              </ul>
            </div>

            <div>
              <div className="card-label" style={{ marginBottom: "12px" }}>Account</div>
              <ul className="landing-footer-links">
                <li><Link to="/signup">Create account</Link></li>
                <li><Link to="/login">Sign in</Link></li>
              </ul>
            </div>
          </div>

          <div className="landing-footer-bottom">
            <span>© {new Date().getFullYear()} ExoVault</span>
            <span>React · Firebase · Recharts</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
