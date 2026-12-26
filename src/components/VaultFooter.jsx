import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowUp, ArrowUpRight } from "lucide-react";
import Wordmark from "./landing/Wordmark";

const NEXT = {
  "/": { to: "/expenses", label: "Open the ledger" },
  "/expenses": { to: "/reports", label: "See the reports" },
  "/reports": { to: "/settings", label: "Set your limits" },
  "/settings": { to: "/", label: "Back to overview" },
};

const NARROW = "(max-width: 700px)";

/** The close of every signed-in page: how long the month has left, where to go next, and the name. */
export default function VaultFooter() {
  const { pathname } = useLocation();
  const [isNarrow, setIsNarrow] = useState(() => window.matchMedia?.(NARROW).matches ?? false);
  const next = NEXT[pathname] || NEXT["/settings"];

  useEffect(() => {
    const query = window.matchMedia?.(NARROW);
    const update = () => setIsNarrow(query.matches);
    query?.addEventListener("change", update);
    return () => query?.removeEventListener("change", update);
  }, []);

  const now = new Date();
  const monthName = now.toLocaleDateString(undefined, { month: "long" });
  const daysLeft = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate();
  const closing = daysLeft === 0 ? "closes tonight." : `closes in ${daysLeft} ${daysLeft === 1 ? "day" : "days"}.`;

  return (
    <footer className="vf">
      <div className="vf-top">
        <p className="vf-line">
          <span>{monthName}</span> <span>{closing}</span>
        </p>
        <Link to={next.to} className="ev-pill ev-pill--accent">
          <span>{next.label}</span>
          <ArrowUpRight size={17} aria-hidden="true" />
        </Link>
      </div>
      <Wordmark stacked={isNarrow} />
      <div className="vf-bottom">
        <span>© {now.getFullYear()} ExoVault</span>
        <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
          <span>Back to top</span>
          <ArrowUp size={14} aria-hidden="true" />
        </button>
      </div>
    </footer>
  );
}
