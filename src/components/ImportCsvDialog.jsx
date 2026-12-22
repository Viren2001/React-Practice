import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, CheckCircle2, FileSpreadsheet, Loader2, Upload, X } from "lucide-react";
import { parseCsv, prepareImport } from "../utils/csvImport";
import { parseLocalDate } from "../utils/dateUtils";

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const PREVIEW_ROWS = 8;
const PROBLEM_ROWS = 20;

/**
 * Lets the user pick a CSV, shows exactly what will be imported and what will be left out, and
 * saves only after they confirm.
 */
export default function ImportCsvDialog({
  open,
  onClose,
  onImport,
  categories = [],
  incomeCategories = [],
  existing = [],
  currency = "₹",
}) {
  const [fileName, setFileName] = useState("");
  const [rows, setRows] = useState(null);
  const [fileError, setFileError] = useState("");
  const [dateOrder, setDateOrder] = useState("auto");
  const [isReading, setIsReading] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);
  const closeButtonRef = useRef(null);

  const reset = () => {
    setFileName("");
    setRows(null);
    setFileError("");
    setDateOrder("auto");
    setIsReading(false);
    setIsImporting(false);
  };

  useEffect(() => {
    if (!open) return undefined;
    closeButtonRef.current?.focus();
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !isImporting) {
        reset();
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, isImporting, onClose]);

  const plan = useMemo(() => {
    if (!rows) return null;
    return prepareImport(rows, { categories, incomeCategories, existing, dateOrder });
  }, [rows, categories, incomeCategories, existing, dateOrder]);

  if (!open) return null;

  const close = () => {
    if (isImporting) return;
    reset();
    onClose();
  };

  const readFile = async (file) => {
    if (!file) return;
    setFileError("");
    setRows(null);
    setDateOrder("auto");
    if (!/\.(csv|txt)$/i.test(file.name) && !/csv|text\/plain/.test(file.type)) {
      setFileError("Choose a .csv file. In Excel or Google Sheets use File > Download > CSV.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setFileError("This file is larger than 5 MB. Split it into smaller files and import them one by one.");
      return;
    }
    setIsReading(true);
    try {
      const text = await file.text();
      setFileName(file.name);
      setRows(parseCsv(text));
    } catch {
      setFileError("This file could not be read. Make sure it is a plain CSV file.");
    } finally {
      setIsReading(false);
    }
  };

  const handleImport = async () => {
    if (!plan || plan.entries.length === 0) return;
    setIsImporting(true);
    const saved = await onImport(plan.entries, plan.newCategories);
    setIsImporting(false);
    if (saved !== false) {
      reset();
      onClose(saved);
    }
  };

  const incomeCount = plan ? plan.entries.filter((e) => e.type === "income").length : 0;
  const spendingCount = plan ? plan.entries.length - incomeCount : 0;
  const formatDate = (date) =>
    parseLocalDate(date).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

  // Rendered on <body> so an animating page (transform) never traps the fixed overlay.
  return createPortal(
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="import-title" onClick={close}>
      <div className="modal-content import-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 id="import-title">Import from CSV</h3>
          <button
            ref={closeButtonRef}
            type="button"
            className="modal-close-btn"
            onClick={close}
            aria-label="Close import"
            disabled={isImporting}
          >
            <X size={20} />
          </button>
        </div>

        <div className="import-body">
          {!plan && (
            <>
              <p className="import-intro">
                Bring in entries from a spreadsheet, a bank statement or an earlier ExoVault export. The file needs a
                row of column names with at least a <strong>name</strong> (or description), an <strong>amount</strong>{" "}
                and a <strong>date</strong>. Category and type columns are used when present.
              </p>
              <div
                role="button"
                tabIndex={0}
                className={`import-dropzone${isDragging ? " dragging" : ""}`}
                onClick={() => fileInputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  readFile(e.dataTransfer.files?.[0]);
                }}
                aria-label="Choose a CSV file to import"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,text/csv,.txt"
                  hidden
                  onChange={(e) => {
                    readFile(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
                {isReading ? (
                  <Loader2 size={24} className="animate-spin" aria-hidden="true" />
                ) : (
                  <Upload size={24} aria-hidden="true" />
                )}
                <span className="import-dropzone-title">{isReading ? "Reading file..." : "Choose a CSV file"}</span>
                <span className="import-dropzone-sub">or drop it here · up to 5 MB</span>
              </div>
              {fileError && (
                <p className="field-error import-error" role="alert">
                  <AlertTriangle size={14} aria-hidden="true" />
                  <span>{fileError}</span>
                </p>
              )}
            </>
          )}

          {plan && (
            <>
              <div className="import-file">
                <FileSpreadsheet size={18} aria-hidden="true" />
                <span className="import-file-name">{fileName}</span>
                <button type="button" className="btn-ghost" onClick={reset} disabled={isImporting}>
                  Choose another
                </button>
              </div>

              {plan.error ? (
                <p className="field-error import-error" role="alert">
                  <AlertTriangle size={14} aria-hidden="true" />
                  <span>{plan.error}</span>
                </p>
              ) : (
                <>
                  <ul className="import-summary">
                    <li className="ok">
                      <CheckCircle2 size={16} aria-hidden="true" />
                      <span>
                        <strong>{plan.entries.length.toLocaleString()}</strong> ready to import
                        {plan.entries.length > 0 && (
                          <>
                            {" "}
                            ({spendingCount.toLocaleString()} spending, {incomeCount.toLocaleString()} income)
                          </>
                        )}
                      </span>
                    </li>
                    {plan.duplicates > 0 && (
                      <li>
                        <span className="import-summary-dot" aria-hidden="true" />
                        <span>
                          <strong>{plan.duplicates.toLocaleString()}</strong> already in your ledger, will be skipped
                        </span>
                      </li>
                    )}
                    {plan.problems.length > 0 && (
                      <li className="warn">
                        <AlertTriangle size={16} aria-hidden="true" />
                        <span>
                          <strong>{plan.problems.length.toLocaleString()}</strong>{" "}
                          {plan.problems.length === 1 ? "row" : "rows"} could not be read, will be skipped
                        </span>
                      </li>
                    )}
                  </ul>

                  {(plan.isDateOrderAmbiguous || dateOrder !== "auto") && (
                    <fieldset className="import-date-order">
                      <legend>How are dates written in this file?</legend>
                      <p>Dates like 03/04/2026 could mean 3 April or 4 March.</p>
                      <div className="import-date-options">
                        {[
                          { value: "dmy", label: "Day first (31/12/2026)" },
                          { value: "mdy", label: "Month first (12/31/2026)" },
                        ].map((option) => (
                          <label key={option.value} className="import-radio">
                            <input
                              type="radio"
                              name="import-date-order"
                              value={option.value}
                              checked={plan.dateOrder === option.value}
                              onChange={() => setDateOrder(option.value)}
                            />
                            <span>{option.label}</span>
                          </label>
                        ))}
                      </div>
                    </fieldset>
                  )}

                  {plan.newCategories.length > 0 && (
                    <p className="import-note">
                      These new categories will be added to your list: <strong>{plan.newCategories.join(", ")}</strong>
                    </p>
                  )}

                  {plan.entries.length > 0 && (
                    <div className="import-preview">
                      <div className="import-preview-title">
                        Preview
                        {plan.entries.length > PREVIEW_ROWS && (
                          <span> · first {PREVIEW_ROWS} of {plan.entries.length.toLocaleString()}</span>
                        )}
                      </div>
                      <ul className="import-preview-list">
                        {plan.entries.slice(0, PREVIEW_ROWS).map((entry, index) => (
                          <li key={index}>
                            <span className="import-preview-main">
                              <span className="import-preview-name">{entry.name}</span>
                              <span className="import-preview-meta">
                                {entry.category} · {formatDate(entry.date)}
                              </span>
                            </span>
                            <span className={`import-preview-amount font-mono-num${entry.type === "income" ? " is-income" : ""}`}>
                              {entry.type === "income" ? "+" : ""}
                              {currency}
                              {entry.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {plan.problems.length > 0 && (
                    <details className="import-problems">
                      <summary>Show rows that will be skipped</summary>
                      <ul>
                        {plan.problems.slice(0, PROBLEM_ROWS).map((problem) => (
                          <li key={problem.line}>
                            Row {problem.line}: {problem.reason}
                          </li>
                        ))}
                        {plan.problems.length > PROBLEM_ROWS && (
                          <li>…and {(plan.problems.length - PROBLEM_ROWS).toLocaleString()} more</li>
                        )}
                      </ul>
                    </details>
                  )}
                </>
              )}
            </>
          )}
        </div>

        <div className="modal-actions import-actions">
          <button type="button" className="btn-secondary" onClick={close} disabled={isImporting}>
            Cancel
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={handleImport}
            disabled={!plan || Boolean(plan.error) || plan.entries.length === 0 || isImporting}
          >
            {isImporting ? (
              <>
                <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                <span>Importing...</span>
              </>
            ) : (
              <span>
                {plan && plan.entries.length > 0
                  ? `Import ${plan.entries.length.toLocaleString()} ${plan.entries.length === 1 ? "entry" : "entries"}`
                  : "Import"}
              </span>
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
