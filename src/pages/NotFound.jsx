import { Link, useLocation } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { DialMark } from "../components/landing/Wordmark";

/** 404 in the landing page's style: the vault dial stands in for the zero. */
function NotFound() {
  const { pathname } = useLocation();
  const { currentUser } = useAuth();

  return (
    <div className={currentUser ? "page-container" : "page-container not-found-standalone"}>
      <div className="nf">
        <p className="nf-code" aria-hidden="true">
          <span>4</span>
          <DialMark />
          <span>4</span>
        </p>
        <h1 className="nf-title">This vault is empty.</h1>
        <p className="nf-text">
          There is nothing at <code>{pathname}</code>. The link may be old or mistyped.
        </p>
        <Link to="/" className="ev-pill ev-pill--accent">
          <ArrowLeft size={16} aria-hidden="true" />
          <span>{currentUser ? "Back to your overview" : "Back to home"}</span>
        </Link>
      </div>
    </div>
  );
}

export default NotFound;
