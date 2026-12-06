import React, { useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { useTheme } from "../contexts/ThemeContext";
import { Link, useNavigate } from "react-router-dom";
import {
  Landmark,
  Sun,
  Moon,
  Eye,
  EyeOff,
  AlertCircle,
  BarChart3,
  SlidersHorizontal,
} from "lucide-react";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const { login } = useAuth();
  const { isDarkMode, toggleTheme } = useTheme();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const validate = () => {
    const errs = {};
    if (!email.trim()) {
      errs.email = "Email address is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errs.email = "Enter a valid email address.";
    }
    if (!password) {
      errs.password = "Password is required.";
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (!validate()) return;

    try {
      setLoading(true);
      await login(email.trim(), password);
      navigate("/");
    } catch (err) {
      if (
        err.code === "auth/invalid-credential" ||
        err.code === "auth/user-not-found" ||
        err.code === "auth/wrong-password"
      ) {
        setError("Incorrect email or password. Please check your credentials and try again.");
      } else if (err.code === "auth/too-many-requests") {
        setError("Too many failed attempts. Wait a moment before trying again.");
      } else {
        setError("Unable to sign in right now. Please try again shortly.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-wrapper">
      <div className="auth-left">
        <div className="auth-top-bar">
          <Link to="/" className="auth-nav">
            <div className="auth-brand-mark" aria-hidden="true">
              <Landmark size={18} />
            </div>
            <span className="auth-brand-text">ExoVault</span>
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            className="btn-icon"
            aria-label={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
          >
            {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>

        <div className="auth-card-shell">
          <h1>Sign in</h1>
          <p className="auth-subtitle">Open your ledger, budgets, and monthly reports.</p>

          {error && (
            <div className="auth-error" role="alert">
              <AlertCircle size={18} aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="auth-group">
              <label htmlFor="login-email">Email</label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? "login-email-err" : undefined}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: "" }));
                }}
              />
              {fieldErrors.email && (
                <div id="login-email-err" className="field-error" role="alert">
                  <AlertCircle size={13} aria-hidden="true" />
                  <span>{fieldErrors.email}</span>
                </div>
              )}
            </div>

            <div className="auth-group">
              <label htmlFor="login-password">Password</label>
              <div className="auth-password-wrap">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={fieldErrors.password ? "login-password-err" : undefined}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: "" }));
                  }}
                />
                <button
                  type="button"
                  className="auth-password-toggle"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {fieldErrors.password && (
                <div id="login-password-err" className="field-error" role="alert">
                  <AlertCircle size={13} aria-hidden="true" />
                  <span>{fieldErrors.password}</span>
                </div>
              )}
            </div>

            <button disabled={loading} className="btn-primary auth-button" type="submit">
              {loading ? "Signing in..." : "Sign in"}
            </button>
          </form>

          <div className="auth-link">
            New to ExoVault? <Link to="/signup">Create an account</Link>
          </div>
        </div>

        <div className="auth-footer-note">
          Synced privately per user with Firebase Authentication &amp; Firestore.
        </div>
      </div>

      <aside className="auth-right" aria-label="Product overview">
        <div className="auth-right-content">
          <div className="auth-right-eyebrow">Your personal ledger</div>
          <h2 className="auth-right-title">Pick up where last month left off.</h2>
          <p className="auth-right-subtitle">
            Review your current burn rate, recurring bills, and category budgets in one focused workspace.
          </p>

          <div className="auth-preview-panel">
            <div className="auth-preview-row">
              <span style={{ color: "rgba(244, 241, 234, 0.7)" }}>Monthly budget pacing</span>
              <span className="font-mono-num" style={{ fontWeight: 700, color: "#7FD1B2" }}>
                On track
              </span>
            </div>
            <div className="auth-preview-row">
              <span style={{ color: "rgba(244, 241, 234, 0.7)" }}>Recurring bill sync</span>
              <span className="font-mono-num" style={{ fontWeight: 700 }}>Automatic</span>
            </div>
            <div className="auth-preview-row">
              <span style={{ color: "rgba(244, 241, 234, 0.7)" }}>Export format</span>
              <span className="font-mono-num" style={{ fontWeight: 700 }}>CSV archive</span>
            </div>
          </div>

          <div className="auth-feature-list">
            <div className="auth-feat">
              <div className="auth-feat-icon" aria-hidden="true">
                <BarChart3 size={18} />
              </div>
              <div>
                <h4>Period-by-period clarity</h4>
                <p>Switch seamlessly between monthly, quarterly, yearly, and full-history reports.</p>
              </div>
            </div>
            <div className="auth-feat">
              <div className="auth-feat-icon" aria-hidden="true">
                <SlidersHorizontal size={18} />
              </div>
              <div>
                <h4>Early threshold alerts</h4>
                <p>Get notified at your chosen budget percentage before overspending happens.</p>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
