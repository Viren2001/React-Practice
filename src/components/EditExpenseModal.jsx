import { useState, useEffect, useRef } from "react";
import { X, AlertCircle, RefreshCw } from "lucide-react";
import { getCategoryIcon } from "../utils/categoryIcons";
import CustomDropdown from "./CustomDropdown";
import ConfirmDialog from "./ConfirmDialog";

function EditExpenseModalContent({ expense, onSave, onClose, categories = [], deleteCategory }) {
  const [name, setName] = useState(expense.name || "");
  const [amount, setAmount] = useState(expense.amount || "");
  const [category, setCategory] = useState(expense.category || "Food");
  const [date, setDate] = useState(expense.date || "");
  const [keepRepeating, setKeepRepeating] = useState(true);
  const [errors, setErrors] = useState({});
  const [categoryToDelete, setCategoryToDelete] = useState(null);

  const nameInputRef = useRef(null);

  useEffect(() => {
    nameInputRef.current?.focus();
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !categoryToDelete) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, categoryToDelete]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!name.trim()) nextErrors.name = "Enter a transaction name.";
    const parsedAmount = parseFloat(amount);
    if (!amount || isNaN(parsedAmount) || parsedAmount <= 0) {
      nextErrors.amount = "Enter an amount greater than zero.";
    }
    if (!date) nextErrors.date = "Select a date.";

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    onSave(expense.id, {
      name: name.trim(),
      amount: parsedAmount,
      category,
      date,
      // Stopping keeps this entry but adds no new copies from next month on.
      ...(expense.isRecurring && !keepRepeating ? { isRecurring: false, recurringStopped: true } : {}),
    });
  };

  const categoryOptions =
    categories.length > 0
      ? categories
      : ["Food", "Transport", "Shopping", "Bills", "Entertainment", "Health", "Education", "Housing", "Work", "Other"];

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-expense-title"
      onClick={onClose}
    >
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 id="edit-expense-title">Edit Transaction</h3>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Close edit modal"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form" noValidate>
          <div className="form-group">
            <label htmlFor="edit-tx-name">Transaction Name</label>
            <input
              ref={nameInputRef}
              id="edit-tx-name"
              type="text"
              maxLength={200}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errors.name) setErrors((p) => ({ ...p, name: "" }));
              }}
              aria-invalid={Boolean(errors.name)}
            />
            {errors.name && (
              <div className="field-error" role="alert">
                <AlertCircle size={13} aria-hidden="true" />
                <span>{errors.name}</span>
              </div>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="edit-tx-amount">Amount</label>
            <input
              id="edit-tx-amount"
              type="number"
              step="0.01"
              min="0.01"
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value);
                if (errors.amount) setErrors((p) => ({ ...p, amount: "" }));
              }}
              aria-invalid={Boolean(errors.amount)}
            />
            {errors.amount && (
              <div className="field-error" role="alert">
                <AlertCircle size={13} aria-hidden="true" />
                <span>{errors.amount}</span>
              </div>
            )}
          </div>

          <div className="form-group">
            <label>Category</label>
            <CustomDropdown
              options={categoryOptions}
              value={category}
              onChange={(val) => setCategory(val)}
              onDelete={deleteCategory ? (cat) => setCategoryToDelete(cat) : undefined}
              icon={getCategoryIcon(category)}
              searchable={true}
            />
          </div>

          <div className="form-group">
            <label htmlFor="edit-tx-date">Date</label>
            <input
              id="edit-tx-date"
              type="date"
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                if (errors.date) setErrors((p) => ({ ...p, date: "" }));
              }}
              aria-invalid={Boolean(errors.date)}
            />
            {errors.date && (
              <div className="field-error" role="alert">
                <AlertCircle size={13} aria-hidden="true" />
                <span>{errors.date}</span>
              </div>
            )}
          </div>

          {expense.isRecurring && (
            <div className="form-group">
              <label htmlFor="edit-tx-repeat">Repeats</label>
              <label htmlFor="edit-tx-repeat" className="repeat-toggle">
                <input
                  id="edit-tx-repeat"
                  type="checkbox"
                  checked={keepRepeating}
                  onChange={(e) => setKeepRepeating(e.target.checked)}
                />
                <RefreshCw size={14} aria-hidden="true" />
                <span>Repeat every month</span>
              </label>
              {!keepRepeating && (
                <p className="repeat-toggle-hint">
                  This entry stays in your ledger, but no new copies will be added after it.
                </p>
              )}
            </div>
          )}

          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Save changes
            </button>
          </div>
        </form>
      </div>

      <ConfirmDialog
        open={Boolean(categoryToDelete)}
        title="Delete category?"
        description={`Remove "${categoryToDelete}" from your categories list? Existing transactions will keep their tag.`}
        confirmLabel="Delete category"
        onConfirm={() => {
          deleteCategory?.(categoryToDelete);
          setCategoryToDelete(null);
        }}
        onCancel={() => setCategoryToDelete(null)}
      />
    </div>
  );
}

function EditExpenseModal({ expense, onSave, onClose, categories = [], deleteCategory }) {
  if (!expense) return null;

  return (
    <EditExpenseModalContent
      key={expense.id}
      expense={expense}
      onSave={onSave}
      onClose={onClose}
      categories={categories}
      deleteCategory={deleteCategory}
    />
  );
}

export default EditExpenseModal;
