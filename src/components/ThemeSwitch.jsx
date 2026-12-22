import { useTheme } from "../contexts/ThemeContext";

/** The light/dark switch from the landing page: a small track with an accent knob. */
export default function ThemeSwitch({ className = "" }) {
  const { isDarkMode, toggleTheme } = useTheme();
  return (
    <button
      type="button"
      className={`ev-theme ${className}`}
      onClick={toggleTheme}
      aria-pressed={isDarkMode}
      aria-label={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
    >
      <span aria-hidden="true">☀</span>
      <i aria-hidden="true" />
      <span aria-hidden="true">☾</span>
    </button>
  );
}
