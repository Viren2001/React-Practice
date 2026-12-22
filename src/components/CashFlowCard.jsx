import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowDownLeft, ArrowUpRight, PiggyBank, Plus } from "lucide-react";
import Skeleton from "./Skeleton";
import { summarizeCashFlow } from "../utils/cashFlow";

const formatMoney = (currency, value) =>
  `${value < 0 ? "-" : ""}${currency}${Math.abs(value).toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;

/** Dashboard summary of money in, money out and what was kept for the selected period. */
export default function CashFlowCard({ expenses = [], incomes = [], month = "All", periodLabel, currency = "₹", isLoaded = true }) {
  const navigate = useNavigate();
  const { income, spent, net, savingsRate } = useMemo(
    () => summarizeCashFlow(expenses, incomes, month),
    [expenses, incomes, month]
  );

  const hasIncome = income > 0;
  const keptShare = hasIncome ? Math.max(0, Math.min(100, savingsRate)) : 0;

  return (
    <section className="card card-static cashflow-card" aria-labelledby="cashflow-title">
      <div className="cashflow-head">
        <div>
          <h3 id="cashflow-title" className="cashflow-title">
            <PiggyBank size={18} aria-hidden="true" />
            <span>Cash flow</span>
          </h3>
          <p className="cashflow-subtitle">Money in, money out and what you kept · {periodLabel}</p>
        </div>
        <button type="button" className="btn-secondary" onClick={() => navigate("/expenses?new=income")}>
          <Plus size={15} aria-hidden="true" />
          <span>Add income</span>
        </button>
      </div>

      {!isLoaded ? (
        <div className="cashflow-grid">
          {[0, 1, 2].map((i) => (
            <div key={i} className="cashflow-stat">
              <Skeleton variant="text" width="50%" height={12} />
              <Skeleton variant="text" width="70%" height={26} style={{ marginTop: "8px" }} />
            </div>
          ))}
        </div>
      ) : (
        <>
          <div className="cashflow-grid content-reveal">
            <div className="cashflow-stat">
              <span className="cashflow-label">
                <ArrowDownLeft size={14} aria-hidden="true" />
                Income
              </span>
              <span className="cashflow-value is-income font-mono-num">{formatMoney(currency, income)}</span>
            </div>
            <div className="cashflow-stat">
              <span className="cashflow-label">
                <ArrowUpRight size={14} aria-hidden="true" />
                Spent
              </span>
              <span className="cashflow-value font-mono-num">{formatMoney(currency, spent)}</span>
            </div>
            <div className="cashflow-stat">
              <span className="cashflow-label">{net >= 0 ? "Kept" : "Overspent"}</span>
              <span className={`cashflow-value font-mono-num ${net >= 0 ? "is-income" : "is-negative"}`}>
                {formatMoney(currency, net)}
              </span>
            </div>
          </div>

          {hasIncome ? (
            <div className="cashflow-meter">
              <div className="cashflow-meter-row">
                <span>Savings rate</span>
                <span className={`font-mono-num ${savingsRate < 0 ? "is-negative" : ""}`}>
                  {savingsRate.toFixed(0)}%
                </span>
              </div>
              <div
                className="cashflow-meter-track"
                role="progressbar"
                aria-label="Share of income kept"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(keptShare)}
              >
                <div className="cashflow-meter-fill" style={{ width: `${keptShare}%` }} />
              </div>
            </div>
          ) : (
            <p className="cashflow-hint">
              Add your salary or other income to see how much of it you keep each month.
            </p>
          )}
        </>
      )}
    </section>
  );
}
