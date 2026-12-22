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
  PieChart,
  ReceiptText,
  Loader2,
} from "lucide-react";
import { DURATION, EASE, staggerContainer, staggerItem } from "../utils/motionPresets";
import GoogleSignInButton from "../components/GoogleSignInButton";

export default function Signup() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const { signup } = useAuth();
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
      errs.password = "Create a password (at least 6 characters).";
    } else if (password.length < 6) {
      errs.password = "Password must be at least 6 characters.";
    }
    if (!passwordConfirm) {
      errs.passwordConfirm = "Please confirm your password.";
    } else if (password !== passwordConfirm) {
      errs.passwordConfirm = "Passwords do not match.";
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
      await signup(email.trim(), password);
      navigate("/");
    } catch (err) {
      if (err.code === "auth/email-already-in-use") {
        setError("An account with this email already exists. Try signing in instead.");
      } else if (err.code === "auth/weak-password") {
        setError("Password should be at least 6 characters.");
      } else {
        setError("Could not create your account right now. Please try again.");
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
          <h1>Create account</h1>
          <p className="auth-subtitle">Start tracking expenses and budgets in under a minute.</p>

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

          <motion.form
            onSubmit={handleSubmit}
            noValidate
            variants={staggerContainer}
            initial="initial"
            animate="animate"
          >
            <motion.div className="auth-group" variants={staggerItem}>
              <label htmlFor="signup-email">Email</label>
              <input
                id="signup-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? "signup-email-err" : undefined}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: "" }));
                }}
              />
              {fieldErrors.email && (
                <div id="signup-email-err" className="field-error" role="alert">
                  <AlertCircle size={13} aria-hidden="true" />
                  <span>{fieldErrors.email}</span>
                </div>
              )}
            </motion.div>

            <motion.div className="auth-group" variants={staggerItem}>
              <label htmlFor="signup-password">Password</label>
              <div className="auth-password-wrap">
                <input
                  id="signup-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="At least 6 characters"
                  value={password}
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={fieldErrors.password ? "signup-password-err" : undefined}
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
                <div id="signup-password-err" className="field-error" role="alert">
                  <AlertCircle size={13} aria-hidden="true" />
                  <span>{fieldErrors.password}</span>
                </div>
              )}
            </motion.div>

            <motion.div className="auth-group" variants={staggerItem}>
              <label htmlFor="signup-password-confirm">Confirm password</label>
              <input
                id="signup-password-confirm"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Re-enter your password"
                value={passwordConfirm}
                aria-invalid={Boolean(fieldErrors.passwordConfirm)}
                aria-describedby={fieldErrors.passwordConfirm ? "signup-confirm-err" : undefined}
                onChange={(e) => {
                  setPasswordConfirm(e.target.value);
                  if (fieldErrors.passwordConfirm) {
                    setFieldErrors((p) => ({ ...p, passwordConfirm: "" }));
                  }
                }}
              />
              {fieldErrors.passwordConfirm && (
                <div id="signup-confirm-err" className="field-error" role="alert">
                  <AlertCircle size={13} aria-hidden="true" />
                  <span>{fieldErrors.passwordConfirm}</span>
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
                  <span>Creating account...</span>
                </>
              ) : (
                "Create free account"
              )}
            </motion.button>
          </motion.form>

          <div className="auth-divider" role="separator">
            <span>or</span>
          </div>
          <GoogleSignInButton
            label="Sign up with Google"
            disabled={loading}
            onError={setError}
            onSuccess={() => navigate("/")}
          />

          <div className="auth-link">
            Already have an account? <Link to="/login">Sign in</Link>
          </div>
        </motion.div>

        <div className="auth-footer-note">
          No bank login required. Export your data to CSV anytime.
        </div>
      </div>

      <aside className="auth-right" aria-label="What is included">
        <motion.div
          className="auth-right-content"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: DURATION.slow, delay: 0.08, ease: EASE.out }}
        >
          <div className="auth-right-eyebrow">What is included</div>
          <h2 className="auth-right-title">A calm workspace for daily money habits.</h2>
          <p className="auth-right-subtitle">
            Log purchases manually or from a receipt photo, track category ceilings, and inspect weekly spending habits.
          </p>

          <div className="auth-feature-list">
            <div className="auth-feat">
              <div className="auth-feat-icon" aria-hidden="true">
                <ReceiptText size={18} />
              </div>
              <div>
                <h4>Smart categorization</h4>
                <p>Merchant names auto-suggest categories, and you can add your own custom tags anytime.</p>
              </div>
            </div>
            <div className="auth-feat">
              <div className="auth-feat-icon" aria-hidden="true">
                <PieChart size={18} />
              </div>
              <div>
                <h4>5-year wealth simulator</h4>
                <p>Test how trimming your top spending category compounds over 12 and 60 months.</p>
              </div>
            </div>
          </div>
        </motion.div>
      </aside>
    </div>
  );
}
