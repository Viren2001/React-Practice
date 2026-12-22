import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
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
  Loader2,
  ArrowLeft,
  MailCheck,
} from "lucide-react";
import GoogleSignInButton from "../components/GoogleSignInButton";
import { DURATION, EASE, staggerContainer, staggerItem } from "../utils/motionPresets";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const { login, resetPassword } = useAuth();
  // "signin" shows the password form; "reset" asks only for the email and sends a reset link.
  const [mode, setMode] = useState("signin");
  const [resetSentTo, setResetSentTo] = useState("");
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
    if (mode === "signin" && !password) {
      errs.password = "Password is required.";
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError("");
    setFieldErrors({});
    setResetSentTo("");
  };

  async function handleReset(e) {
    e.preventDefault();
    setError("");
    if (!validate()) return;

    try {
      setLoading(true);
      await resetPassword(email.trim());
      setResetSentTo(email.trim());
    } catch (err) {
      if (err.code === "auth/invalid-email") {
        setFieldErrors({ email: "Enter a valid email address." });
      } else if (err.code === "auth/too-many-requests") {
        setError("Too many reset requests. Wait a few minutes and try again.");
      } else if (err.code === "auth/user-not-found") {
        // Shown as sent anyway, so the form never reveals which emails have accounts.
        setResetSentTo(email.trim());
      } else {
        setError("Could not send the reset email right now. Please try again shortly.");
      }
    } finally {
      setLoading(false);
    }
  }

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

        <motion.div
          className="auth-card-shell"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: DURATION.slow, ease: EASE.out }}
        >
          <h1>{mode === "reset" ? "Reset password" : "Sign in"}</h1>
          <p className="auth-subtitle">
            {mode === "reset"
              ? "Enter your account email and we will send you a link to choose a new password."
              : "Open your ledger, budgets, and monthly reports."}
          </p>

          <AnimatePresence>
            {error && (
              <motion.div
                className="auth-error"
                role="alert"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: DURATION.fast, ease: EASE.out }}
              >
                <AlertCircle size={18} aria-hidden="true" />
                <span>{error}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {mode === "reset" ? (
            resetSentTo ? (
              <div className="auth-success" role="status">
                <MailCheck size={20} aria-hidden="true" />
                <div>
                  <strong>Check your inbox</strong>
                  <p>
                    If an account exists for <span className="auth-success-email">{resetSentTo}</span>, a reset
                    link is on its way. It can take a minute, and may land in spam.
                  </p>
                </div>
              </div>
            ) : (
              <form onSubmit={handleReset} noValidate>
                <div className="auth-group">
                  <label htmlFor="reset-email">Email</label>
                  <input
                    id="reset-email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    autoFocus
                    aria-invalid={Boolean(fieldErrors.email)}
                    aria-describedby={fieldErrors.email ? "reset-email-err" : undefined}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: "" }));
                    }}
                  />
                  {fieldErrors.email && (
                    <div id="reset-email-err" className="field-error" role="alert">
                      <AlertCircle size={13} aria-hidden="true" />
                      <span>{fieldErrors.email}</span>
                    </div>
                  )}
                </div>
                <button disabled={loading} className="btn-primary auth-button" type="submit">
                  {loading ? (
                    <>
                      <Loader2 size={17} className="animate-spin" aria-hidden="true" />
                      <span>Sending link...</span>
                    </>
                  ) : (
                    "Send reset link"
                  )}
                </button>
              </form>
            )
          ) : (
          <>
          <motion.form
            onSubmit={handleSubmit}
            noValidate
            variants={staggerContainer}
            initial="initial"
            animate="animate"
          >
            <motion.div className="auth-group" variants={staggerItem}>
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
            </motion.div>

            <motion.div className="auth-group" variants={staggerItem}>
              <div className="auth-label-row">
                <label htmlFor="login-password">Password</label>
                <button type="button" className="auth-text-btn" onClick={() => switchMode("reset")}>
                  Forgot password?
                </button>
              </div>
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
            </motion.div>

            <motion.button
              variants={staggerItem}
              disabled={loading}
              className="btn-primary auth-button"
              type="submit"
            >
              {loading ? (
                <>
                  <Loader2 size={17} className="animate-spin" aria-hidden="true" />
                  <span>Signing in...</span>
                </>
              ) : (
                "Sign in"
              )}
            </motion.button>
          </motion.form>

          <div className="auth-divider" role="separator">
            <span>or</span>
          </div>
          <GoogleSignInButton disabled={loading} onError={setError} onSuccess={() => navigate("/")} />
          </>
          )}

          {mode === "reset" ? (
            <div className="auth-link">
              <button type="button" className="auth-text-btn auth-back-btn" onClick={() => switchMode("signin")}>
                <ArrowLeft size={15} aria-hidden="true" />
                <span>Back to sign in</span>
              </button>
            </div>
          ) : (
            <div className="auth-link">
              New to ExoVault? <Link to="/signup">Create an account</Link>
            </div>
          )}
        </motion.div>

        <div className="auth-footer-note">
          Synced privately per user with Firebase Authentication &amp; Firestore.
        </div>
      </div>

      <aside className="auth-right" aria-label="Product overview">
        <motion.div
          className="auth-right-content"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: DURATION.slow, delay: 0.08, ease: EASE.out }}
        >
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
        </motion.div>
      </aside>
    </div>
  );
}
