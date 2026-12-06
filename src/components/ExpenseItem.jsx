import { X } from "lucide-react";

function ExpenseItem({ expense, deleteExpense }) {
  return (
    <li className="expense-item">
      <div className="expense-item-left">
        <div className="expense-item-info">
          <p className="expense-item-name">{expense.title || expense.name}</p>
          <span className="expense-item-meta">{expense.category}</span>
        </div>
      </div>

      <div className="expense-item-right">
        <p className="expense-item-amount">₹{expense.amount}</p>
        <button
          type="button"
          className="btn-action delete"
          aria-label="✕"
          onClick={() => deleteExpense(expense.id)}
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>
    </li>
  );
}

export default ExpenseItem;
