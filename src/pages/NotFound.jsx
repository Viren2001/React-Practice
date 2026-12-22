import { Link, useLocation } from "react-router-dom";
import { Compass, ArrowLeft } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";

function NotFound() {
  const { pathname } = useLocation();
  const { currentUser } = useAuth();

  return (
    <div className={currentUser ? "page-container" : "page-container not-found-standalone"}>
      <div className="empty-state not-found">
        <div className="empty-state-icon" aria-hidden="true">
          <Compass size={26} />
        </div>
        <h1 className="empty-state-title">Page not found</h1>
        <p className="empty-state-subtitle">
          There is nothing at <code>{pathname}</code>. The link may be old or mistyped.
        </p>
        <Link to="/" className="btn-primary">
          <ArrowLeft size={16} aria-hidden="true" />
          <span>{currentUser ? "Back to dashboard" : "Back to home"}</span>
        </Link>
      </div>
    </div>
  );
}

export default NotFound;
