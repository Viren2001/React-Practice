import { useEffect, useState } from "react";
import { MailWarning, RefreshCw, Send, X } from "lucide-react";
import { useAuth, hasPasswordSignIn } from "../contexts/AuthContext";
import { useToast } from "../contexts/ToastContext";

const DISMISS_KEY = "exovault_verify_banner_dismissed";
const RESEND_COOLDOWN_SECONDS = 60;

function readDismissed(uid) {
  try {
    return sessionStorage.getItem(DISMISS_KEY) === uid;
  } catch {
    return false;
  }
}

/** Reminds email-and-password users to confirm their address. Google accounts are already verified. */
export default function VerifyEmailBanner() {
  const { currentUser, isEmailVerified, resendVerification, refreshUser } = useAuth();
  const toast = useToast();
  const [isDismissed, setIsDismissed] = useState(() => readDismissed(currentUser?.uid));
  const [cooldown, setCooldown] = useState(0);
  const [isChecking, setIsChecking] = useState(false);

  const needsVerification = Boolean(currentUser && hasPasswordSignIn(currentUser) && !isEmailVerified);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  // Coming back from the email tab usually means the link was clicked.
  useEffect(() => {
    if (!needsVerification) return undefined;
    const handleFocus = () => {
      refreshUser().catch(() => {});
    };
    window.addEventListener("focus", handleFocus);
    return () => window.removeEventListener("focus", handleFocus);
  }, [needsVerification, refreshUser]);

  if (!needsVerification || isDismissed) return null;

  const handleResend = async () => {
    try {
      await resendVerification();
      setCooldown(RESEND_COOLDOWN_SECONDS);
      toast?.success("Verification email sent");
    } catch (error) {
      if (error?.code === "auth/too-many-requests") {
        setCooldown(RESEND_COOLDOWN_SECONDS);
        toast?.warning("Too many emails sent. Wait a minute and try again.");
      } else {
        toast?.error("Could not send the email. Please try again.");
      }
    }
  };

  const handleCheck = async () => {
    setIsChecking(true);
    try {
      const verified = await refreshUser();
      if (verified) toast?.success("Email verified. Thank you!");
      else toast?.info("Not verified yet. Open the link in the email we sent.");
    } catch {
      toast?.error("Could not check right now. Please try again.");
    } finally {
      setIsChecking(false);
    }
  };

  const handleDismiss = () => {
    try {
      sessionStorage.setItem(DISMISS_KEY, currentUser.uid);
    } catch {
      // Storage may be unavailable; the banner simply hides for this page view.
    }
    setIsDismissed(true);
  };

  return (
    <div className="verify-banner" role="status">
      <div className="verify-banner-text">
        <MailWarning size={18} aria-hidden="true" />
        <span>
          Confirm your email: we sent a link to <strong>{currentUser.email}</strong>.
        </span>
      </div>
      <div className="verify-banner-actions">
        <button type="button" className="btn-secondary" onClick={handleResend} disabled={cooldown > 0}>
          <Send size={14} aria-hidden="true" />
          <span>{cooldown > 0 ? `Resend in ${cooldown}s` : "Resend email"}</span>
        </button>
        <button type="button" className="btn-primary" onClick={handleCheck} disabled={isChecking}>
          <RefreshCw size={14} className={isChecking ? "animate-spin" : undefined} aria-hidden="true" />
          <span>I have verified</span>
        </button>
        <button type="button" className="btn-icon verify-banner-close" onClick={handleDismiss} aria-label="Hide this reminder">
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
