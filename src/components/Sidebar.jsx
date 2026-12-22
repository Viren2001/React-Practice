import { useState, useEffect, useRef } from "react";
import { NavLink, Link, useNavigate, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { Plus, LogOut, ArrowUpRight } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { DialMark } from "./landing/Wordmark";
import ThemeSwitch from "./ThemeSwitch";

const NAV_LINKS = [
  { path: "/", label: "Overview", desc: "Your month at a glance" },
  { path: "/expenses", label: "Ledger", desc: "Every entry, in and out" },
  { path: "/reports", label: "Reports", desc: "Where the money went" },
  { path: "/settings", label: "Settings", desc: "Budget, currency, account" },
];

const isLinkActive = (path, pathname) => (path === "/" ? pathname === "/" : pathname.startsWith(path));

function Sidebar() {
  const { logout, currentUser, authHint } = useAuth();
  const displayEmail = currentUser?.email || authHint?.email || "";
  const navigate = useNavigate();
  const location = useLocation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isTucked, setIsTucked] = useState(false);
  const [prevPathname, setPrevPathname] = useState(location.pathname);
  const menuButtonRef = useRef(null);
  const sheetRef = useRef(null);

  // A new page closes the phone menu.
  if (location.pathname !== prevPathname) {
    setPrevPathname(location.pathname);
    setIsMenuOpen(false);
  }

  useEffect(() => {
    if (!isMenuOpen) return undefined;
    document.body.style.overflow = "hidden";
    sheetRef.current?.querySelector("a")?.focus({ preventScroll: true });
    const onKeyDown = (event) => {
      if (event.key !== "Escape") return;
      setIsMenuOpen(false);
      menuButtonRef.current?.focus();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isMenuOpen]);

  // On phones the top bar steps aside while reading down and comes back on the way up.
  useEffect(() => {
    let lastY = window.scrollY;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const y = window.scrollY;
        if (Math.abs(y - lastY) < 6) return;
        setIsTucked(y > lastY && y > 120);
        lastY = y;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  async function handleLogout() {
    try {
      setIsMenuOpen(false);
      await logout();
      navigate("/login");
    } catch (error) {
      console.error("Failed to sign out", error);
    }
  }

  const initial = displayEmail.charAt(0).toUpperCase();

  return (
    <>
      {/* Desktop rail */}
      <aside className="ev-rail" aria-label="Primary navigation">
        <Link to="/" className="ev-brand" aria-label="ExoVault overview">
          <DialMark />
          <span>ExoVault</span>
        </Link>

        <Link to="/expenses?new=1" className="ev-pill ev-pill--accent ev-rail-add">
          <Plus size={17} aria-hidden="true" />
          <span>Add an entry</span>
        </Link>

        <nav className="ev-rail-nav">
          <span className="ev-rail-label">Menu</span>
          {NAV_LINKS.map((item, index) => {
            const isActive = isLinkActive(item.path, location.pathname);
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/"}
                className={`ev-rail-link${isActive ? " is-active" : ""}`}
              >
                {isActive && (
                  <motion.i
                    layoutId="evRailDot"
                    className="ev-rail-dot"
                    aria-hidden="true"
                    transition={{ type: "spring", stiffness: 480, damping: 36 }}
                  />
                )}
                <span className="ev-rail-text">{item.label}</span>
                <span className="ev-rail-index" aria-hidden="true">0{index + 1}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="ev-rail-foot">
          <div className="ev-rail-row">
            <span className="ev-rail-label">Theme</span>
            <ThemeSwitch />
          </div>
          {displayEmail && (
            <div className="ev-user" title={displayEmail}>
              <span className="ev-user-avatar" aria-hidden="true">{initial}</span>
              <span className="ev-user-email">{displayEmail}</span>
            </div>
          )}
          <button type="button" className="ev-signout" onClick={handleLogout}>
            <LogOut size={15} aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Phone and tablet bar */}
      <header className={`ev-topbar${isTucked && !isMenuOpen ? " is-tucked" : ""}${isMenuOpen ? " is-open" : ""}`}>
        <Link to="/" className="ev-brand" aria-label="ExoVault overview">
          <DialMark />
          <span>ExoVault</span>
        </Link>
        <button
          ref={menuButtonRef}
          type="button"
          className="ev-menu-btn"
          onClick={() => setIsMenuOpen((open) => !open)}
          aria-expanded={isMenuOpen}
          aria-controls="ev-sheet"
        >
          <span>{isMenuOpen ? "Close" : "Menu"}</span>
          <i aria-hidden="true" />
        </button>
      </header>

      <div
        id="ev-sheet"
        ref={sheetRef}
        className={`ev-sheet${isMenuOpen ? " is-open" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label="Navigation"
        inert={!isMenuOpen}
      >
        <nav className="ev-sheet-nav" aria-label="Pages">
          {NAV_LINKS.map((item, index) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/"}
              className={({ isActive }) => `ev-sheet-link${isActive ? " is-active" : ""}`}
              style={{ "--i": index }}
              onClick={() => setIsMenuOpen(false)}
            >
              <span className="ev-sheet-mask">
                <span className="ev-sheet-text">
                  {item.label}
                  <small>{item.desc}</small>
                </span>
              </span>
              <span className="ev-sheet-index" aria-hidden="true">0{index + 1}</span>
            </NavLink>
          ))}
        </nav>

        <div className="ev-sheet-foot">
          <Link to="/expenses?new=1" className="ev-pill ev-pill--accent" onClick={() => setIsMenuOpen(false)}>
            <Plus size={17} aria-hidden="true" />
            <span>Add an entry</span>
            <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
          <div className="ev-sheet-row">
            {displayEmail ? (
              <div className="ev-user" title={displayEmail}>
                <span className="ev-user-avatar" aria-hidden="true">{initial}</span>
                <span className="ev-user-email">{displayEmail}</span>
              </div>
            ) : (
              <span />
            )}
            <ThemeSwitch />
          </div>
          {displayEmail && (
            <button type="button" className="ev-signout" onClick={handleLogout}>
              <LogOut size={15} aria-hidden="true" />
              <span>Sign out</span>
            </button>
          )}
        </div>
      </div>
    </>
  );
}

export default Sidebar;
