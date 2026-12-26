import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { LayoutGrid, LogOut, Plus, ReceiptText, SlidersHorizontal } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { DialMark } from "./landing/Wordmark";
import ThemeSwitch from "./ThemeSwitch";

const LINKS = [
  { path: "/", label: "Overview", icon: <DialMark /> },
  { path: "/expenses", label: "Ledger", icon: <ReceiptText size={19} aria-hidden="true" /> },
  { path: "/reports", label: "Reports", icon: <LayoutGrid size={19} aria-hidden="true" /> },
  { path: "/settings", label: "Settings", icon: <SlidersHorizontal size={19} aria-hidden="true" /> },
];

const isLinkActive = (path, pathname) => (path === "/" ? pathname === "/" : pathname.startsWith(path));

/** App navigation: a slim bar at the top of the page and a floating dock at the bottom of the screen. */
function Sidebar() {
  const { logout, currentUser, authHint } = useAuth();
  const email = currentUser?.email || authHint?.email || "";
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const accountRef = useRef(null);
  const accountButtonRef = useRef(null);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  useEffect(() => {
    if (!isAccountOpen) return undefined;
    const onPointerDown = (event) => {
      if (!accountRef.current?.contains(event.target)) setIsAccountOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key !== "Escape") return;
      setIsAccountOpen(false);
      accountButtonRef.current?.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [isAccountOpen]);

  async function handleLogout() {
    try {
      setIsAccountOpen(false);
      await logout();
      navigate("/login");
    } catch (error) {
      console.error("Failed to sign out", error);
    }
  }

  return (
    <>
      <header className="vt">
        <Link to="/" className="ev-brand" aria-label="ExoVault overview">
          <DialMark />
          <span>ExoVault</span>
        </Link>
        <div className="vt-side">
          <ThemeSwitch />
          <div className="vt-account" ref={accountRef}>
            <button
              ref={accountButtonRef}
              type="button"
              className="vt-avatar"
              onClick={() => setIsAccountOpen((open) => !open)}
              aria-expanded={isAccountOpen}
              aria-label="Account"
            >
              {email.charAt(0).toUpperCase() || "?"}
            </button>
            {isAccountOpen && (
              <div className="vt-menu">
                {email && <span className="vt-email">{email}</span>}
                <button type="button" onClick={handleLogout}>
                  <LogOut size={15} aria-hidden="true" />
                  <span>Sign out</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <nav className="dock" aria-label="Pages">
        {LINKS.map(({ path, label, icon }) => {
          const isActive = isLinkActive(path, pathname);
          return (
            <NavLink key={path} to={path} end={path === "/"} className={`dock-link${isActive ? " is-active" : ""}`}>
              {isActive && (
                <motion.i
                  layoutId="dockActive"
                  className="dock-active"
                  aria-hidden="true"
                  transition={{ type: "spring", stiffness: 420, damping: 36 }}
                />
              )}
              <span className="dock-icon">{icon}</span>
              <span className="dock-label">{label}</span>
            </NavLink>
          );
        })}
        <Link to="/expenses?new=1" className="dock-add" aria-label="Add an entry" title="Add an entry">
          <Plus size={20} aria-hidden="true" />
          <span>Add</span>
        </Link>
      </nav>
    </>
  );
}

export default Sidebar;
