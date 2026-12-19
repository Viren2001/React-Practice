import { useState, useEffect, useRef } from "react";
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useTheme } from "../contexts/ThemeContext";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  ReceiptText,
  BarChart3,
  Settings,
  LogOut,
  Sun,
  Moon,
  X,
  ChevronRight,
  Landmark,
  Menu,
} from "lucide-react";

function Sidebar() {
  const { logout, currentUser, authHint } = useAuth();
  const { isDarkMode, toggleTheme } = useTheme();
  const displayEmail = currentUser?.email || authHint?.email || "";
  const navigate = useNavigate();
  const location = useLocation();
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [prevPathname, setPrevPathname] = useState(location.pathname);
  const closeDrawerBtnRef = useRef(null);
  const openDrawerBtnRef = useRef(null);

  if (location.pathname !== prevPathname) {
    setPrevPathname(location.pathname);
    setIsMobileOpen(false);
  }

  useEffect(() => {
    if (isMobileOpen) {
      document.body.style.overflow = "hidden";
      closeDrawerBtnRef.current?.focus();
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isMobileOpen]);

  useEffect(() => {
    if (!isMobileOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setIsMobileOpen(false);
        openDrawerBtnRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMobileOpen]);

  async function handleLogout() {
    try {
      setIsMobileOpen(false);
      await logout();
      navigate("/login");
    } catch (error) {
      console.error("Failed to sign out", error);
    }
  }

  const navLinks = [
    {
      path: "/",
      label: "Overview",
      icon: LayoutDashboard,
      desc: "Monthly spend, budget & pacing",
    },
    {
      path: "/expenses",
      label: "Ledger",
      icon: ReceiptText,
      desc: "Log, filter & export expenses",
    },
    {
      path: "/reports",
      label: "Reports",
      icon: BarChart3,
      desc: "Category splits & weekly habits",
    },
    {
      path: "/settings",
      label: "Settings",
      icon: Settings,
      desc: "Budgets, currency & alerts",
    },
  ];

  return (
    <>
      {/* Desktop Navigation Rail */}
      <aside className="sidebar desktop-sidebar" aria-label="Primary navigation">
        <div className="sidebar-brand">
          <NavLink to="/" className="brand-lockup">
            <div className="brand-mark" aria-hidden="true">
              <Landmark size={20} />
            </div>
            <div>
              <div className="logo-text">ExoVault</div>
              <div className="logo-sub">Personal Ledger</div>
            </div>
          </NavLink>
        </div>

        <nav className="nav">
          {navLinks.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.path === "/"
                ? location.pathname === "/"
                : location.pathname.startsWith(item.path);
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/"}
                className={`nav-item ${isActive ? "active" : ""}`}
                style={{ position: "relative" }}
              >
                {isActive && (
                  <motion.span
                    layoutId="sidebarActivePill"
                    className="nav-active-pill"
                    aria-hidden="true"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                )}
                <Icon size={18} aria-hidden="true" style={{ position: "relative", zIndex: 1 }} />
                <span className="nav-label" style={{ position: "relative", zIndex: 1 }}>
                  {item.label}
                </span>
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-footer-row">
            <span className="sidebar-footer-label">
              {isDarkMode ? "Dark theme" : "Light theme"}
            </span>
            <button
              type="button"
              onClick={toggleTheme}
              className="theme-btn"
              aria-label={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
              title={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
            >
              {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>

          {displayEmail && (
            <div className="user-info">
              <div className="user-avatar-chip" aria-hidden="true">
                {displayEmail.charAt(0).toUpperCase()}
              </div>
              <div className="user-email" title={displayEmail}>
                {displayEmail}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={handleLogout}
            className="logout-btn"
          >
            <LogOut size={16} aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Mobile & Tablet Top Bar */}
      <header className="mobile-header-bar">
        <NavLink to="/" className="brand-lockup" style={{ color: "var(--text-main)" }}>
          <div className="brand-mark" style={{ width: "36px", height: "36px" }} aria-hidden="true">
            <Landmark size={18} />
          </div>
          <div>
            <div className="logo-text" style={{ color: "var(--text-main)", fontSize: "18px" }}>
              ExoVault
            </div>
          </div>
        </NavLink>

        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <button
            type="button"
            onClick={toggleTheme}
            className="mobile-theme-btn"
            aria-label={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
          >
            {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          <button
            ref={openDrawerBtnRef}
            type="button"
            onClick={() => setIsMobileOpen(!isMobileOpen)}
            className={`burger-toggle-btn ${isMobileOpen ? "active" : ""}`}
            aria-label={isMobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={isMobileOpen}
            aria-controls="mobile-nav-drawer"
          >
            {isMobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </header>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {isMobileOpen && (
          <motion.div
            id="mobile-nav-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            className="burger-drawer-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setIsMobileOpen(false)}
          >
            <motion.div
              className="burger-drawer-container"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="burger-drawer-header">
                <div className="brand-lockup">
                  <div className="brand-mark" aria-hidden="true">
                    <Landmark size={18} />
                  </div>
                  <div>
                    <div className="logo-text">ExoVault</div>
                    <div className="logo-sub">Navigation</div>
                  </div>
                </div>

                <button
                  ref={closeDrawerBtnRef}
                  type="button"
                  onClick={() => {
                    setIsMobileOpen(false);
                    openDrawerBtnRef.current?.focus();
                  }}
                  className="unique-close-btn"
                  aria-label="Close navigation menu"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="burger-drawer-body">
                <div className="drawer-section-label">Workspaces</div>
                <nav className="burger-nav-list" aria-label="Mobile navigation links">
                  {navLinks.map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.path}
                        to={item.path}
                        end={item.path === "/"}
                        onClick={() => setIsMobileOpen(false)}
                        className={({ isActive }) => `burger-nav-item ${isActive ? "active" : ""}`}
                      >
                        <div className="burger-item-icon" aria-hidden="true">
                          <Icon size={20} />
                        </div>
                        <div style={{ flex: 1 }}>
                          <div className="burger-item-title">{item.label}</div>
                          <div className="burger-item-desc">{item.desc}</div>
                        </div>
                        <ChevronRight size={18} aria-hidden="true" />
                      </NavLink>
                    );
                  })}
                </nav>
              </div>

              <div className="burger-drawer-footer">
                {displayEmail && (
                  <div className="burger-user-card">
                    <div className="burger-user-avatar" aria-hidden="true">
                      {displayEmail.charAt(0).toUpperCase()}
                    </div>
                    <div style={{ overflow: "hidden", flex: 1 }}>
                      <div className="sidebar-footer-label" style={{ fontSize: "10px" }}>
                        Signed in
                      </div>
                      <div className="burger-user-email">{displayEmail}</div>
                    </div>
                  </div>
                )}

                <div style={{ display: "flex", gap: "10px", width: "100%" }}>
                  <button
                    type="button"
                    onClick={toggleTheme}
                    className="burger-action-btn theme"
                  >
                    {isDarkMode ? <Sun size={16} /> : <Moon size={16} />}
                    <span>{isDarkMode ? "Light" : "Dark"}</span>
                  </button>

                  {displayEmail && (
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="burger-action-btn logout"
                    >
                      <LogOut size={16} />
                      <span>Sign out</span>
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export default Sidebar;
