import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, Eye, EyeOff, KeyRound, Loader2, Trash2, X } from "lucide-react";
import { useAuth, hasPasswordSignIn } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";
import { collapseDrawer } from "../utils/motionPresets";

const CONFIRM_WORD = "DELETE";
const MIN_PASSWORD_LENGTH = 6;

function reauthErrorMessage(error) {
  switch (error?.code) {
    case "auth/wrong-password":
    case "auth/invalid-credential":
    case "auth/invalid-login-credentials":
      return "Your current password is not right.";
    case "auth/too-many-requests":
      return "Too many attempts. Wait a few minutes and try again.";
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "The Google window was closed before you confirmed.";
    case "auth/popup-blocked":
      return "Your browser blocked the Google window. Allow pop-ups for this site and try again.";
    case "auth/user-mismatch":
      return "Choose the same Google account you are signed in with.";
    case "auth/network-request-failed":
      return "No connection. Check your internet and try again.";
    default:
      return "";
  }
}

function PasswordInput({ id, label, value, onChange, autoComplete, error, describedBy }) {
  const [isVisible, setIsVisible] = useState(false);
  return (
    <div className="form-group">
      <label htmlFor={id}>{label}</label>
      <div className="auth-password-wrap">
        <input
          id={id}
          type={isVisible ? "text" : "password"}
          autoComplete={autoComplete}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
        />
        <button
          type="button"
          className="auth-password-toggle"
          onClick={() => setIsVisible((v) => !v)}
          aria-label={isVisible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
        >
          {isVisible ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </div>
    </div>
  );
}

function ChangePasswordForm({ onDone }) {
  const { changePassword } = useAuth();
  const toast = useToast();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!current) return setError("Enter your current password.");
    if (next.length < MIN_PASSWORD_LENGTH) return setError(`Your new password needs at least ${MIN_PASSWORD_LENGTH} characters.`);
    if (next === current) return setError("Choose a password different from your current one.");
    if (next !== confirm) return setError("The new passwords do not match.");

    setError("");
    setIsSaving(true);
    try {
      await changePassword(current, next);
      toast?.success("Password changed");
      onDone();
    } catch (err) {
      if (err?.code === "auth/weak-password") setError("That password is too weak. Try a longer one.");
      else setError(reauthErrorMessage(err) || "Could not change your password. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form className="security-form" onSubmit={handleSubmit} noValidate>
      <PasswordInput
        id="security-current-password"
        label="Current password"
        value={current}
        onChange={setCurrent}
        autoComplete="current-password"
        error={error}
      />
      <PasswordInput
        id="security-new-password"
        label="New password"
        value={next}
        onChange={setNext}
        autoComplete="new-password"
        error={error}
      />
      <PasswordInput
        id="security-confirm-password"
        label="Confirm new password"
        value={confirm}
        onChange={setConfirm}
        autoComplete="new-password"
        error={error}
      />
      {error && (
        <p className="field-error security-error" role="alert">
          <AlertTriangle size={14} aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
      <div className="security-form-actions">
        <button type="button" className="btn-secondary" onClick={onDone} disabled={isSaving}>
          Cancel
        </button>
        <button type="submit" className="btn-primary" disabled={isSaving}>
          {isSaving && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
          <span>{isSaving ? "Saving..." : "Change password"}</span>
        </button>
      </div>
    </form>
  );
}

function DeleteAccountDialog({ open, onClose, deleteAccountData, usesPassword, email }) {
  const { reauthenticate, deleteAccount } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [typed, setTyped] = useState("");
  const [error, setError] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const cancelRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    cancelRef.current?.focus();
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !isDeleting) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, isDeleting, onClose]);

  if (!open) return null;

  const canDelete = typed.trim().toUpperCase() === CONFIRM_WORD && (!usesPassword || password.length > 0);

  const handleDelete = async () => {
    if (!canDelete) return;
    setError("");
    setIsDeleting(true);
    try {
      // Confirm it is really the owner first, so nothing is removed if this step fails.
      await reauthenticate(password);
    } catch (err) {
      setError(reauthErrorMessage(err) || "Could not confirm it is you. Please try again.");
      setIsDeleting(false);
      return;
    }
    try {
      await deleteAccountData();
      await deleteAccount();
      toast?.success("Your account and data have been deleted");
      navigate("/", { replace: true });
    } catch (err) {
      console.error("Account deletion failed:", err);
      setError("Something went wrong part-way. Sign in again and retry; anything left will be removed then.");
      setIsDeleting(false);
    }
  };

  // Rendered on <body>: the settings card animates with a transform, which would trap a fixed overlay.
  return createPortal(
    <div className="modal-overlay" role="alertdialog" aria-modal="true" aria-labelledby="delete-account-title" onClick={() => !isDeleting && onClose()}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <span className="security-danger-icon" aria-hidden="true">
              <AlertTriangle size={18} />
            </span>
            <h3 id="delete-account-title">Delete your account?</h3>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose} aria-label="Close" disabled={isDeleting}>
            <X size={18} />
          </button>
        </div>
        <div className="modal-form">
          <p className="security-text">
            This permanently deletes {email ? <strong>{email}</strong> : "your account"}, every spending and income entry, your budgets and your
            settings. It cannot be undone. If you might want your data later, export a CSV first.
          </p>
          {usesPassword && (
            <PasswordInput
              id="delete-account-password"
              label="Your password"
              value={password}
              onChange={setPassword}
              autoComplete="current-password"
              error={error}
            />
          )}
          {!usesPassword && (
            <p className="security-text">Google will ask you to confirm your account before anything is deleted.</p>
          )}
          <div className="form-group">
            <label htmlFor="delete-account-confirm">Type {CONFIRM_WORD} to confirm</label>
            <input
              id="delete-account-confirm"
              type="text"
              autoComplete="off"
              autoCapitalize="characters"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleDelete();
                }
              }}
            />
          </div>
          {error && (
            <p className="field-error security-error" role="alert">
              <AlertTriangle size={14} aria-hidden="true" />
              <span>{error}</span>
            </p>
          )}
          <div className="modal-actions">
            <button ref={cancelRef} type="button" className="btn-secondary" onClick={onClose} disabled={isDeleting}>
              Keep my account
            </button>
            <button
              type="button"
              className="btn-primary security-danger-btn"
              onClick={handleDelete}
              disabled={!canDelete || isDeleting}
            >
              {isDeleting && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
              <span>{isDeleting ? "Deleting..." : "Delete forever"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

/** Password and account removal controls for the Settings account card. */
export default function AccountSecurity({ deleteAccountData }) {
  const { currentUser } = useAuth();
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const usesPassword = hasPasswordSignIn(currentUser);

  return (
    <div className="security-section">
      <div className="settings-divider" />
      <div className="settings-row">
        <div>
          <div className="settings-item-label">Password</div>
          <div className="settings-item-desc">
            {usesPassword ? "Change the password you sign in with" : "You sign in with Google, so there is no password to manage here"}
          </div>
        </div>
        {usesPassword && !isChangingPassword && (
          <button type="button" className="btn-secondary" onClick={() => setIsChangingPassword(true)}>
            <KeyRound size={15} aria-hidden="true" />
            <span>Change</span>
          </button>
        )}
      </div>
      <AnimatePresence initial={false}>
        {usesPassword && isChangingPassword && (
          <motion.div variants={collapseDrawer} initial="initial" animate="animate" exit="exit">
            <ChangePasswordForm onDone={() => setIsChangingPassword(false)} />
          </motion.div>
        )}
      </AnimatePresence>

      <div className="settings-divider" />
      <div className="settings-row">
        <div>
          <div className="settings-item-label">Delete account</div>
          <div className="settings-item-desc">Remove your account and all of its data for good</div>
        </div>
        <button type="button" className="btn-danger-soft" onClick={() => setIsDeleteOpen(true)}>
          <Trash2 size={15} aria-hidden="true" />
          <span>Delete</span>
        </button>
      </div>

      <DeleteAccountDialog
        open={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        deleteAccountData={deleteAccountData}
        usesPassword={usesPassword}
        email={currentUser?.email || ""}
      />
    </div>
  );
}
