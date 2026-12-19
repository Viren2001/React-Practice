import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useTheme, PALETTES } from "../contexts/ThemeContext";
import "../styles/ExoVaultLoader.css";

const LOADING_MESSAGES = [
  "Initializing your financial workspace...",
  "Securing your financial data...",
  "Analyzing expense insights...",
  "Preparing your budget analytics...",
  "Synchronizing your dashboard...",
  "Almost ready...",
];

export default function ExoVaultLoader({
  isReady = false,
  authLoading = true,
  error = "",
  onRetry,
  onComplete,
}) {
  const prefersReducedMotion = useReducedMotion();
  const { isDarkMode, palette } = useTheme();
  const [progress, setProgress] = useState(0);
  const [messageIndex, setMessageIndex] = useState(0);
  const [isExiting, setIsExiting] = useState(false);

  const themeVars = useMemo(() => {
    const active = PALETTES.find((p) => p.id === palette) || PALETTES[0];
    const [bg, primary, accent] = isDarkMode ? active.swatches.dark : active.swatches.light;
    return {
      "--loader-bg": bg,
      "--loader-primary": primary,
      "--loader-accent": accent,
      "--loader-text": isDarkMode ? "#f8fafc" : "#0f172a",
      "--loader-muted": isDarkMode ? "#94a3b8" : "#64748b",
      "--loader-grid": isDarkMode ? "rgba(255, 255, 255, 0.03)" : "rgba(15, 23, 42, 0.045)",
      "--loader-border": isDarkMode ? "rgba(255, 255, 255, 0.1)" : "rgba(15, 23, 42, 0.1)",
      "--loader-track": isDarkMode ? "rgba(255, 255, 255, 0.08)" : "rgba(15, 23, 42, 0.08)",
      "--loader-tile-bg": isDarkMode
        ? "linear-gradient(180deg, rgba(255, 255, 255, 0.055) 0%, rgba(255, 255, 255, 0.015) 100%)"
        : "linear-gradient(180deg, rgba(255, 255, 255, 0.9) 0%, rgba(255, 255, 255, 0.6) 100%)",
      "--loader-tile-shadow": isDarkMode
        ? "0 12px 32px -8px rgba(0, 0, 0, 0.75), inset 0 1px 0 rgba(255, 255, 255, 0.14)"
        : "0 12px 28px -8px rgba(15, 23, 42, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.9)",
      "--loader-ring-base": isDarkMode ? "rgba(255, 255, 255, 0.07)" : "rgba(15, 23, 42, 0.08)",
      "--loader-ring-tick": isDarkMode ? "rgba(255, 255, 255, 0.12)" : "rgba(15, 23, 42, 0.14)",
    };
  }, [isDarkMode, palette]);

  const targetProgress = useMemo(() => {
    if (isReady) return 100;
    if (authLoading) return 42;
    return 84;
  }, [isReady, authLoading]);

  useEffect(() => {
    if (error) return undefined;

    let rafId;
    const tick = () => {
      setProgress((prev) => {
        if (prev >= targetProgress) return prev;
        const diff = targetProgress - prev;
        const step = isReady ? Math.max(diff * 0.22, 1.8) : Math.max(diff * 0.06, 0.35);
        return Math.min(prev + step, targetProgress);
      });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [targetProgress, isReady, error]);

  useEffect(() => {
    if (isReady || error) return undefined;

    const interval = setInterval(() => {
      setMessageIndex((prev) => (prev + 1) % (LOADING_MESSAGES.length - 1));
    }, 1500);

    return () => clearInterval(interval);
  }, [isReady, error]);

  useEffect(() => {
    if (!isReady || isExiting) return undefined;

    if (progress >= 99.5) {
      const timer = setTimeout(() => {
        setIsExiting(true);
      }, prefersReducedMotion ? 50 : 180);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [isReady, progress, isExiting, prefersReducedMotion]);

  const displayProgress = isReady && progress >= 99.5 ? 100 : progress;
  const roundedProgress = Math.min(100, Math.round(displayProgress));
  const activeMessage = isReady
    ? LOADING_MESSAGES[LOADING_MESSAGES.length - 1]
    : LOADING_MESSAGES[messageIndex];

  return (
    <motion.div
      className="exovault-loader-overlay"
      style={themeVars}
      role="status"
      aria-live="polite"
      aria-label="Loading ExoVault"
      initial={{ opacity: 1 }}
      animate={isExiting ? { opacity: 0 } : { opacity: 1 }}
      transition={{ duration: prefersReducedMotion ? 0.15 : 0.42, ease: [0.22, 1, 0.36, 1] }}
      onAnimationComplete={() => {
        if (isExiting && onComplete) {
          onComplete();
        }
      }}
    >
      {/* Subtle architectural hairline grid */}
      <div className="exovault-loader-grid" aria-hidden="true" />

      {/* Centered Editorial Stage */}
      <motion.div
        className="exovault-loader-stage"
        initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.96, y: 12 }}
        animate={
          isExiting
            ? { opacity: 0, scale: prefersReducedMotion ? 1 : 0.96, y: prefersReducedMotion ? 0 : -6 }
            : { opacity: 1, scale: 1, y: 0 }
        }
        transition={{ duration: prefersReducedMotion ? 0.15 : 0.45, ease: [0.22, 1, 0.36, 1] }}
      >
        {/* Precision Vault Dial Emblem */}
        <div className="exovault-logo-stage">
          {/* Outer rotating emerald arc */}
          <motion.svg
            className="exovault-logo-ring-outer"
            viewBox="0 0 96 96"
            fill="none"
            animate={prefersReducedMotion ? undefined : { rotate: 360 }}
            transition={{ duration: 9, repeat: Infinity, ease: "linear" }}
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="exoDialGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="var(--loader-primary)" stopOpacity="0.95" />
                <stop offset="55%" stopColor="var(--loader-accent)" stopOpacity="0.55" />
                <stop offset="100%" stopColor="var(--loader-primary)" stopOpacity="0" />
              </linearGradient>
            </defs>
            <circle
              cx="48"
              cy="48"
              r="45"
              stroke="var(--loader-ring-base)"
              strokeWidth="1"
            />
            <circle
              cx="48"
              cy="48"
              r="45"
              stroke="url(#exoDialGrad)"
              strokeWidth="1.5"
              strokeDasharray="96 186"
              strokeLinecap="round"
            />
          </motion.svg>

          {/* Inner precision tick ring */}
          <motion.svg
            className="exovault-logo-ring-inner"
            viewBox="0 0 74 74"
            fill="none"
            animate={prefersReducedMotion ? undefined : { rotate: -360 }}
            transition={{ duration: 18, repeat: Infinity, ease: "linear" }}
            aria-hidden="true"
          >
            <circle
              cx="37"
              cy="37"
              r="34"
              stroke="var(--loader-ring-tick)"
              strokeWidth="1"
              strokeDasharray="1.5 7.5"
            />
          </motion.svg>

          {/* Minimalist Vault Monogram */}
          <motion.div
            className="exovault-logo-core"
            initial={prefersReducedMotion ? false : { scale: 0.88, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.45, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect
                x="3.5"
                y="3.5"
                width="17"
                height="17"
                rx="4.5"
                stroke="var(--loader-text)"
                strokeOpacity="0.85"
                strokeWidth="1.5"
              />
              <circle
                cx="12"
                cy="12"
                r="4"
                stroke="var(--loader-primary)"
                strokeWidth="1.5"
              />
              <path
                d="M12 10.2V13.8M10.2 12H13.8"
                stroke="var(--loader-accent)"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            </svg>
          </motion.div>
        </div>

        {/* Brand Name & Tagline */}
        <h1 className="exovault-brand-name">ExoVault</h1>
        <p className="exovault-brand-tagline">Your finances. In perfect focus.</p>

        {/* Razor-thin Progress Bar & Status */}
        <div className="exovault-progress-wrapper">
          <div
            className="exovault-progress-track"
            role="progressbar"
            aria-valuenow={roundedProgress}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="exovault-progress-fill"
              style={{ width: `${displayProgress}%` }}
            />
          </div>

          <div className="exovault-progress-meta">
            <AnimatePresence mode="wait">
              <motion.span
                key={activeMessage}
                className="exovault-status-message"
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -5 }}
                transition={{ duration: 0.22, ease: "easeOut" }}
              >
                {activeMessage}
              </motion.span>
            </AnimatePresence>

            <span className="exovault-progress-percent">{roundedProgress}%</span>
          </div>
        </div>

        {/* Graceful Firebase Error Handling */}
        {error && (
          <div className="exovault-loader-error">
            <p className="exovault-loader-error-text">{error}</p>
            {onRetry && (
              <button
                type="button"
                className="exovault-loader-retry-btn"
                onClick={onRetry}
              >
                Retry Connection
              </button>
            )}
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
