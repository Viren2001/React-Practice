import { useCallback, useEffect, useRef, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { ArrowRight, Moon, Sun } from "lucide-react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useAuth } from "../contexts/AuthContext";
import { useTheme } from "../contexts/ThemeContext";
import Wordmark, { DialMark } from "../components/landing/Wordmark";
import SentenceScene from "../components/landing/SentenceScene";
import FeatureScene from "../components/landing/FeatureScene";
import ReceiptScene from "../components/landing/ReceiptScene";
import Faq from "../components/landing/Faq";
import { useLandingMotion } from "../components/landing/useLandingMotion";
import "../styles/Landing.css";

const NARROW = "(max-width: 700px), (max-aspect-ratio: 4/5)";

const STEPS = [
  ["Create your account", "An email and a password. No bank login."],
  ["Set a monthly limit", "Pick your currency, then cap the month and any category you like."],
  ["Log as you spend", "Type it, tag it, move on. The dashboard keeps pace for you."],
];

function useMediaQuery(query) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => setMatches(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [query]);
  return matches;
}

function Pill({ to, children, variant = "solid" }) {
  return (
    <Link to={to} className={`lp-pill lp-pill--${variant}`}>
      <span className="lp-pill-text" data-text={children}><span>{children}</span></span>
      <ArrowRight size={16} aria-hidden="true" />
    </Link>
  );
}

function ThemeToggle() {
  const { isDarkMode, toggleTheme } = useTheme();
  return (
    <button
      type="button"
      className="lp-theme"
      onClick={toggleTheme}
      aria-label={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
    >
      <Sun size={14} aria-hidden="true" />
      <i className={isDarkMode ? "is-dark" : ""} />
      <Moon size={14} aria-hidden="true" />
    </button>
  );
}

function LandingNav() {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => {
      if (e.type === "keydown" ? e.key === "Escape" : !menuRef.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener("keydown", close);
    document.addEventListener("pointerdown", close);
    return () => {
      document.removeEventListener("keydown", close);
      document.removeEventListener("pointerdown", close);
    };
  }, [open]);

  return (
    <header className="lp-nav" data-nav data-tone-target="paper">
      <a href="#top" className="lp-nav-logo" aria-label="ExoVault, back to top"><DialMark /></a>
      <nav className="lp-menu" ref={menuRef} aria-label="Main">
        <button type="button" aria-expanded={open} aria-controls="lp-menu-list" onClick={() => setOpen(!open)}>
          {open ? "Close" : "Menu"}<i aria-hidden="true" />
        </button>
        <ul id="lp-menu-list" className={open ? "is-open" : ""} inert={!open} onClick={() => setOpen(false)}>
          <li><a href="#logging">Logging</a></li>
          <li><a href="#features">Features</a></li>
          <li><a href="#start">How it works</a></li>
          <li><a href="#questions">Questions</a></li>
          <li><Link to="/login">Sign in</Link></li>
          <li><Link to="/signup">Start free</Link></li>
        </ul>
      </nav>
    </header>
  );
}

export default function Landing({ isReady = true }) {
  const { currentUser } = useAuth();
  const rootRef = useRef(null);
  const stacked = useMediaQuery(NARROW);
  const refresh = useCallback(() => ScrollTrigger.refresh(), []);

  useLandingMotion(rootRef, { ready: isReady && !currentUser, stacked });

  if (currentUser) return <Navigate to="/" replace />;

  return (
    <div className="lp" id="top" ref={rootRef}>
      <LandingNav />

      <div className="lp-main" data-main>
        <section className="lp-hero" data-hero data-tone="paper">
          <div className="lp-hero-stage">
            <Wordmark stacked={stacked} className="lp-hero-mark" />

            <div className="lp-hero-top" data-hero-ui>
              <h1>
                <span className="lp-mask"><span>Know where your money goes.</span></span>
                <span className="lp-mask"><span>Before the month ends.</span></span>
              </h1>
              <Pill to="/signup">Start free</Pill>
            </div>

            <div className="lp-hero-bottom" data-hero-ui>
              <span>Personal expense ledger</span>
              <span className="lp-hero-links">
                <Link to="/login">Sign in</Link>
                <ThemeToggle />
              </span>
            </div>

            <p className="lp-hero-inside lp-h2">
              <span className="lp-mask" data-inside><span>Money rarely disappears.</span></span>
              <span className="lp-mask" data-inside><span>It just goes unwritten.</span></span>
            </p>
          </div>
        </section>

        <SentenceScene />
        <FeatureScene />
        <ReceiptScene />

        <section className="lp-split" id="start" data-tone="paper">
          <h2 className="lp-h2" data-lines>Three steps.<br />No bank login.</h2>
          <ol className="lp-rows">
            {STEPS.map(([title, text], i) => (
              <li key={title} data-row>
                <span className="lp-row-num">{i + 1}</span>
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="lp-split" id="questions" data-tone="paper">
          <h2 className="lp-h2" data-lines>Fair<br />questions.</h2>
          <Faq onToggle={refresh} />
        </section>
      </div>

      <footer className="lp-footer" data-footer data-tone="ink">
        <div className="lp-footer-top">
          <div>
            <h2 className="lp-h2">
              <span className="lp-mask" data-footer-line><span>It starts with</span></span>
              <span className="lp-mask" data-footer-line><span>one coffee.</span></span>
            </h2>
            <div className="lp-footer-actions">
              <Pill to="/signup" variant="accent">Create free account</Pill>
              <Pill to="/login" variant="line">Sign in</Pill>
            </div>
          </div>
          <ul className="lp-footer-links">
            <li><a href="#logging">Logging</a></li>
            <li><a href="#features">Features</a></li>
            <li><a href="#start">How it works</a></li>
            <li><a href="#questions">Questions</a></li>
          </ul>
        </div>
        <Wordmark stacked={stacked} className="lp-footer-mark" />
        <div className="lp-footer-bottom">
          <span>© {new Date().getFullYear()} ExoVault</span>
          <ThemeToggle />
          <a href="#top">Back to top</a>
        </div>
      </footer>
    </div>
  );
}
