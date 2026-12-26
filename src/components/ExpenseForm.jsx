import { useState, useRef } from "react";
import { getCategoryIcon } from "../utils/categoryIcons";
import { Check, X, Sparkles, Upload, Loader2, AlertCircle } from "lucide-react";
import CustomDropdown from "./CustomDropdown";
import ConfirmDialog from "./ConfirmDialog";
import { autoCategorize } from "../utils/autoCategorize";
import { parseReceiptImage } from "../utils/geminiService";
import { getLocalDate } from "../utils/dateUtils";
import { useToast } from "../contexts/ToastContext";
import { INCOME_TYPE } from "../utils/transactionTypes";

/** Form for a new entry. kind="income" drops the receipt scanner and custom categories. */
function ExpenseForm({ addExpense, categories = [], addCategory, deleteCategory, kind = "expense" }) {
  const isIncomeForm = kind === INCOME_TYPE;
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState(categories[0] || "Food");
  const [date, setDate] = useState(() => getLocalDate());
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [hasManuallyChangedCategory, setHasManuallyChangedCategory] = useState(false);
  const [isAutoSuggesting, setIsAutoSuggesting] = useState(false);
  const [isRecurring, setIsRecurring] = useState(false);
  const [errors, setErrors] = useState({});
  const [categoryToDelete, setCategoryToDelete] = useState(null);

  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState("");
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef(null);
  const toast = useToast();

  const validate = () => {
    const nextErrors = {};
    if (!name.trim()) {
      nextErrors.name = isIncomeForm ? "Enter where this money came from." : "Enter a merchant or description.";
    }
    const parsedAmount = parseFloat(amount);
    if (!amount || isNaN(parsedAmount) || parsedAmount <= 0) {
      nextErrors.amount = "Enter an amount greater than zero.";
    }
    if (!category) {
      nextErrors.category = "Select a category.";
    }
    if (!date) {
      nextErrors.date = "Choose a transaction date.";
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    addExpense({
      id: Date.now(),
      name: name.trim(),
      amount: parseFloat(amount),
      category,
      date: date || getLocalDate(),
      isRecurring,
      ...(isIncomeForm ? { type: INCOME_TYPE } : {}),
    });

    setName("");
    setAmount("");
    setCategory(categories[0] || "Food");
    setDate(getLocalDate());
    setHasManuallyChangedCategory(false);
    setIsAutoSuggesting(false);
    setIsRecurring(false);
    setErrors({});
  };

  const handleNameChange = (e) => {
    const newName = e.target.value;
    setName(newName);
    if (errors.name) setErrors((prev) => ({ ...prev, name: "" }));

    if (!hasManuallyChangedCategory && !isIncomeForm) {
      const suggestedCategory = autoCategorize(newName, categories);
      if (suggestedCategory) {
        setCategory(suggestedCategory);
        setIsAutoSuggesting(true);
      } else if (isAutoSuggesting) {
        // The earlier match was only part of a longer word, such as "car" in "cardigan".
        setCategory(categories[0] || "Food");
        setIsAutoSuggesting(false);
      }
    }
  };

  const handleCategoryChange = (val) => {
    if (val === "ADD_NEW") {
      setIsAddingCategory(true);
    } else {
      setCategory(val);
      setHasManuallyChangedCategory(true);
      setIsAutoSuggesting(false);
      if (errors.category) setErrors((prev) => ({ ...prev, category: "" }));
    }
  };

  const handleSaveNewCategory = (e) => {
    if (e) e.stopPropagation();
    const trimmed = newCategoryName.trim();
    if (!trimmed) {
      handleCancelNewCategory();
      return;
    }
    if (categories.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
      setErrors((prev) => ({ ...prev, category: `Category "${trimmed}" already exists.` }));
      return;
    }
    addCategory(trimmed);
    setCategory(trimmed);
    setNewCategoryName("");
    setIsAddingCategory(false);
    setErrors((prev) => ({ ...prev, category: "" }));
  };

  const handleCancelNewCategory = (e) => {
    if (e) e.stopPropagation();
    setIsAddingCategory(false);
    setNewCategoryName("");
    setCategory(categories[0] || "Food");
  };

  const fileToBase64 = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result.split(",")[1]);
      reader.onerror = (error) => reject(error);
    });

  const processReceiptFile = async (file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setScanError("Upload an image file (PNG, JPG, or WEBP).");
      return;
    }

    setIsScanning(true);
    setScanError("");

    try {
      const base64 = await fileToBase64(file);
      toast?.info("Reading receipt details...");
      const parsed = await parseReceiptImage(base64, file.type, categories);

      if (parsed) {
        if (parsed.name) setName(parsed.name);
        if (parsed.amount) setAmount(String(parsed.amount));
        if (parsed.category) setCategory(parsed.category);
        if (parsed.date) setDate(parsed.date);

        setErrors({});
        setIsAutoSuggesting(true);
        toast?.success("Receipt fields populated. Review and save.");
      }
    } catch (err) {
      console.error(err);
      setScanError("Could not read this receipt. Try again or enter the details manually.");
      toast?.error("Receipt scan failed.");
    } finally {
      setIsScanning(false);
    }
  };

  const handleFileChange = (e) => {
    processReceiptFile(e.target.files?.[0]);
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") setDragActive(true);
    else if (e.type === "dragleave") setDragActive(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files?.[0]) processReceiptFile(e.dataTransfer.files[0]);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px", width: "100%" }}>
      {/* Receipt Vision Scanner */}
      {!isIncomeForm && (
      <div
        role="button"
        tabIndex={0}
        aria-label="Upload or drop receipt image to auto-fill expense"
        className={`receipt-scanner-zone ${dragActive ? "drag-active" : ""}`}
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
      >
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept="image/*"
          style={{ display: "none" }}
        />

        {isScanning ? (
          <div style={{ display: "flex", alignItems: "center", gap: "10px", padding: "12px", color: "var(--primary)" }}>
            <Loader2 className="animate-spin" size={20} aria-hidden="true" />
            <span className="receipt-scanner-text">Extracting merchant, amount, and date...</span>
          </div>
        ) : (
          <div style={{ display: "flex", alignItems: "center", gap: "14px", flexWrap: "wrap", justifyContent: "center" }}>
            <div className="receipt-scanner-icon-wrap" aria-hidden="true">
              <Upload size={18} />
            </div>
            <div style={{ textAlign: "left" }}>
              <div className="receipt-scanner-text">Upload or drop a receipt image</div>
              <p className="receipt-scanner-subtext">
                Pre-fills merchant, amount, category, and date before saving.
              </p>
            </div>
          </div>
        )}

        {scanError && (
          <div className="field-error" role="alert">
            <AlertCircle size={14} aria-hidden="true" />
            <span>{scanError}</span>
          </div>
        )}
      </div>
      )}

      {/* Expense Fields */}
      <form
        onSubmit={handleSubmit}
        noValidate
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
          gap: "16px",
          alignItems: "start",
        }}
      >
        <div className="form-group">
          <label htmlFor="expense-name-input">{isIncomeForm ? "Income source" : "What was it?"}</label>
          <input
            id="expense-name-input"
            type="text"
            maxLength={200}
            placeholder={isIncomeForm ? "e.g. Monthly salary" : "e.g. Starbucks Coffee"}
            value={name}
            onChange={handleNameChange}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "expense-name-err" : undefined}
          />
          {errors.name && (
            <div id="expense-name-err" className="field-error" role="alert">
              <AlertCircle size={13} aria-hidden="true" />
              <span>{errors.name}</span>
            </div>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="expense-amount-input">Amount</label>
          <input
            id="expense-amount-input"
            type="number"
            step="0.01"
            min="0.01"
            placeholder="0.00"
            value={amount}
            onChange={(e) => {
              setAmount(e.target.value);
              if (errors.amount) setErrors((prev) => ({ ...prev, amount: "" }));
            }}
            aria-invalid={Boolean(errors.amount)}
            aria-describedby={errors.amount ? "expense-amount-err" : undefined}
          />
          {errors.amount && (
            <div id="expense-amount-err" className="field-error" role="alert">
              <AlertCircle size={13} aria-hidden="true" />
              <span>{errors.amount}</span>
            </div>
          )}
        </div>

        <div className="form-group">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <label>Category</label>
            {isAutoSuggesting && (
              <span
                style={{
                  fontSize: "10px",
                  color: "var(--primary)",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                  fontWeight: 700,
                  background: "var(--primary-soft)",
                  padding: "2px 7px",
                  borderRadius: "999px",
                }}
              >
                <Sparkles size={10} aria-hidden="true" /> Suggested
              </span>
            )}
          </div>
          {!isAddingCategory ? (
            <CustomDropdown
              options={isIncomeForm ? categories : [...categories, "+ Add New"]}
              value={category}
              onChange={(val) => {
                if (val === "+ Add New") setIsAddingCategory(true);
                else handleCategoryChange(val);
              }}
              onDelete={isIncomeForm ? undefined : (cat) => setCategoryToDelete(cat)}
              icon={getCategoryIcon(category)}
              searchable={true}
            />
          ) : (
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <input
                autoFocus
                type="text"
                placeholder="Category name..."
                aria-label="New category name"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleSaveNewCategory(e);
                  }
                  if (e.key === "Escape") handleCancelNewCategory(e);
                }}
              />
              <button
                type="button"
                onClick={handleSaveNewCategory}
                aria-label="Save category"
                className="btn-primary"
                style={{ width: "44px", padding: 0, flexShrink: 0 }}
              >
                <Check size={16} />
              </button>
              <button
                type="button"
                onClick={handleCancelNewCategory}
                aria-label="Cancel new category"
                className="btn-secondary"
                style={{ width: "44px", padding: 0, flexShrink: 0 }}
              >
                <X size={16} />
              </button>
            </div>
          )}
          {errors.category && (
            <div className="field-error" role="alert">
              <AlertCircle size={13} aria-hidden="true" />
              <span>{errors.category}</span>
            </div>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="expense-date-input">Date</label>
          <input
            id="expense-date-input"
            type="date"
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              if (errors.date) setErrors((prev) => ({ ...prev, date: "" }));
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

        <div className="form-group">
          <label htmlFor="isRecurring">Frequency</label>
          <label
            htmlFor="isRecurring"
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              minHeight: "46px",
              background: "var(--bg-input)",
              border: "1.5px solid var(--border)",
              borderRadius: "var(--radius-md)",
              padding: "0 14px",
              cursor: "pointer",
              textTransform: "none",
              color: "var(--text-main)",
              fontSize: "14px",
              fontWeight: 600,
            }}
          >
            <input
              type="checkbox"
              id="isRecurring"
              checked={isRecurring}
              onChange={(e) => setIsRecurring(e.target.checked)}
              style={{
                width: "18px",
                height: "18px",
                minHeight: "18px",
                accentColor: "var(--primary)",
                cursor: "pointer",
              }}
            />
            <span>Monthly recurring</span>
          </label>
        </div>

        <div className="form-group">
          <label style={{ visibility: "hidden" }} aria-hidden="true">Submit</label>
          <button type="submit" className="btn-primary" style={{ minHeight: "46px", width: "100%" }}>
            {isIncomeForm ? "Add income" : "Add spending"}
          </button>
        </div>
      </form>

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

export default ExpenseForm;
