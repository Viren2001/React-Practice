import React, { useState, useEffect, useRef } from "react";
import { useBlocker } from "react-router-dom";
import CustomDropdown from "../components/CustomDropdown";
import PageHeader from "../components/PageHeader";
import ConfirmDialog from "../components/ConfirmDialog";
import Skeleton from "../components/Skeleton";
import { useAuth } from "../contexts/AuthContext";
import { useTheme } from "../contexts/ThemeContext";
import { useToast } from "../contexts/ToastContext";
import { db } from "../firebase";
import { collection, query, where, addDoc, updateDoc, doc, onSnapshot } from "firebase/firestore";
import {
  Sun,
  Moon,
  Download,
  Save,
  User,
  Palette,
  Bell,
  DollarSign,
  Trash2,
  AlertCircle,
  AlertTriangle,
  RefreshCw,
  Check,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { DURATION, EASE, staggerContainer, staggerItem } from "../utils/motionPresets";
import { getCategoryIcon } from "../utils/categoryIcons";
import { exportToCSV } from "../utils/exportCSV";
import { formatPeriodLabel } from "../utils/dateUtils";

function Settings({
  expenses = [],
  month,
  categories = [],
  addCategory,
  deleteCategory,
  isSettingsLoaded = true,
  syncError = "",
  retrySync,
}) {
  const { currentUser } = useAuth();
  const { isDarkMode, toggleTheme, palette, setPalette, palettes } = useTheme();
  const toast = useToast();

  const [monthlyBudget, setMonthlyBudget] = useState(0);
  const [categoryBudgets, setCategoryBudgets] = useState({});
  const [alertThreshold, setAlertThreshold] = useState(80);
  const [currency, setCurrency] = useState("₹");
  const [settingsDocId, setSettingsDocId] = useState(null);
  const [newCatName, setNewCatName] = useState("");
  const [catError, setCatError] = useState("");
  const [budgetError, setBudgetError] = useState("");
  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [categoryToDelete, setCategoryToDelete] = useState(null);

  const initialValues = useRef({});
  const [isLoaded, setIsLoaded] = useState(false);

  const normalizeCategoryBudgets = (budgets = {}) => {
    const normalized = {};
    Object.keys(budgets)
      .sort()
      .forEach((key) => {
        const value = budgets[key];
        if (value === "" || value === null || value === undefined) return;
        const num = Number(value);
        if (!isNaN(num)) normalized[key] = num;
      });
    return normalized;
  };

  const normalizeCategories = (cats = []) => [...cats].sort();

  const blocker = useBlocker(({ nextLocation }) => {
    return isDirty && !nextLocation.pathname.includes("settings");
  });

  useEffect(() => {
    if (!currentUser) return;

    const q = query(collection(db, "settings"), where("userId", "==", currentUser.uid));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      if (!snapshot.empty) {
        const data = snapshot.docs[0].data();
        setSettingsDocId(snapshot.docs[0].id);

        const budgetValue = Number(data.monthlyBudget || 0);
        const catBudgetsValue = data.categoryBudgets || {};
        const thresholdValue = Number(data.alertThreshold || 80);
        const currencyValue = data.currency || "₹";
        const categoriesValue = data.categories || categories;

        setMonthlyBudget(budgetValue);
        setCategoryBudgets(catBudgetsValue);
        setAlertThreshold(thresholdValue);
        setCurrency(currencyValue);

        if (!isLoaded) {
          initialValues.current = {
            monthlyBudget: budgetValue,
            categoryBudgets: normalizeCategoryBudgets(catBudgetsValue),
            alertThreshold: thresholdValue,
            currency: currencyValue,
            categories: normalizeCategories(categoriesValue),
          };
          setIsLoaded(true);
        }
      } else if (!isLoaded) {
        initialValues.current = {
          monthlyBudget: 0,
          categoryBudgets: {},
          alertThreshold: 80,
          currency: "₹",
          categories: normalizeCategories(categories),
        };
        setIsLoaded(true);
      }
    });

    return unsubscribe;
  }, [currentUser, categories, isLoaded]);

  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  useEffect(() => {
    if (!isLoaded || !initialValues.current.currency) return;

    const currentValues = {
      monthlyBudget: Number(monthlyBudget),
      categoryBudgets: normalizeCategoryBudgets(categoryBudgets),
      alertThreshold: Number(alertThreshold),
      currency,
      categories: normalizeCategories(categories),
    };

    const isDifferent = JSON.stringify(currentValues) !== JSON.stringify(initialValues.current);
    if (isDifferent !== isDirty) {
      setIsDirty(isDifferent);
    }
  }, [monthlyBudget, categoryBudgets, alertThreshold, currency, categories, isLoaded, isDirty]);

  const handleSave = async () => {
    if (!currentUser) return;
    if (Number(monthlyBudget) < 0 || isNaN(Number(monthlyBudget))) {
      setBudgetError("Monthly budget cannot be negative.");
      return;
    }
    setBudgetError("");
    setIsSaving(true);

    try {
      const settingsData = {
        userId: currentUser.uid,
        monthlyBudget: Number(monthlyBudget),
        categoryBudgets: normalizeCategoryBudgets(categoryBudgets),
        alertThreshold: Number(alertThreshold),
        currency,
        categories,
        updatedAt: Date.now(),
      };

      if (settingsDocId) {
        await updateDoc(doc(db, "settings", settingsDocId), settingsData);
      } else {
        settingsData.createdAt = Date.now();
        await addDoc(collection(db, "settings"), settingsData);
      }

      initialValues.current = {
        monthlyBudget: Number(monthlyBudget),
        categoryBudgets: normalizeCategoryBudgets(categoryBudgets),
        alertThreshold: Number(alertThreshold),
        currency,
        categories: normalizeCategories(categories),
      };
      setIsDirty(false);
      toast?.success("Preferences saved");
    } catch {
      toast?.error("Failed to save preferences. Please retry.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddCat = async () => {
    const trimmed = newCatName.trim();
    if (!trimmed) {
      setCatError("Enter a category name.");
      return;
    }
    if (trimmed.length > 32) {
      setCatError("Keep category names under 32 characters.");
      return;
    }
    if (categories.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
      setCatError(`"${trimmed}" already exists.`);
      return;
    }
    setCatError("");
    const ok = await addCategory(trimmed);
    if (ok !== false) {
      setNewCatName("");
      toast?.success(`Added category "${trimmed}"`);
    }
  };

  const handleExportCSV = () => {
    if (!expenses || expenses.length === 0) {
      toast?.warning("No expenses to export");
      return;
    }
    exportToCSV(expenses, month);
    toast?.success("Period CSV exported");
  };

  const handleExportAll = () => {
    if (!expenses || expenses.length === 0) {
      toast?.warning("No expenses to export");
      return;
    }
    exportToCSV(expenses);
    toast?.success("Full CSV archive exported");
  };

  const ready = isSettingsLoaded && isLoaded;

  return (
    <motion.div
      className="page-container"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
    >
      <PageHeader
        eyebrow="Settings"
        title="Preferences & budgets"
        subtitle="Configure monthly caps, per-category limits, currency, alert thresholds, and CSV backups."
        actions={
          <AnimatePresence>
            {isDirty && (
              <motion.div
                initial={{ opacity: 0, y: -4, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.96 }}
                transition={{ duration: DURATION.fast, ease: EASE.out }}
                style={{
                  background: "var(--warning-soft)",
                  color: "var(--warning)",
                  padding: "8px 14px",
                  borderRadius: "var(--radius-md)",
                  fontSize: "12px",
                  fontWeight: 700,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  border: "1px solid rgba(154, 91, 12, 0.25)",
                }}
                role="status"
              >
                <AlertCircle size={15} aria-hidden="true" />
                <span>Unsaved changes</span>
              </motion.div>
            )}
          </AnimatePresence>
        }
      />

      {syncError && (
        <div className="status-banner status-banner-error" role="alert">
          <span style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
            <AlertTriangle size={18} aria-hidden="true" />
            <span>{syncError}</span>
          </span>
          {retrySync && (
            <button type="button" className="btn-secondary" onClick={retrySync}>
              <RefreshCw size={15} aria-hidden="true" />
              <span>Retry</span>
            </button>
          )}
        </div>
      )}

      {!ready ? (
        <div className="settings-grid">
          <Skeleton style={{ height: "130px" }} />
          <Skeleton style={{ height: "180px" }} />
          <Skeleton style={{ height: "420px" }} />
          <Skeleton style={{ height: "170px" }} />
          <Skeleton style={{ height: "140px" }} />
        </div>
      ) : (
        <motion.div
          className="settings-grid"
          variants={staggerContainer}
          initial="initial"
          animate="animate"
        >
          {/* Profile Card */}
          <motion.div variants={staggerItem} className="card card-static">
            <div className="settings-card-header">
              <User size={18} aria-hidden="true" />
              <h3>Account</h3>
            </div>
            <div className="settings-card-body">
              <div className="settings-profile-info">
                <div className="settings-avatar" aria-hidden="true">
                  {currentUser?.email?.charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="settings-email">{currentUser?.email}</div>
                  <div className="settings-label">Synced Firebase profile</div>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Appearance & Currency */}
          <motion.div variants={staggerItem} className="card card-static" style={{ zIndex: 50 }}>
            <div className="settings-card-header">
              <Palette size={18} aria-hidden="true" />
              <h3>Appearance &amp; currency</h3>
            </div>
            <div className="settings-card-body">
              <div className="settings-row">
                <div>
                  <div className="settings-item-label">Color theme</div>
                  <div className="settings-item-desc">Switch between paper light and slate dark</div>
                </div>
                <button type="button" onClick={toggleTheme} className="btn-secondary">
                  {isDarkMode ? <Sun size={16} /> : <Moon size={16} />}
                  <span>{isDarkMode ? "Light mode" : "Dark mode"}</span>
                </button>
              </div>
              <div className="settings-divider" />
              <div className="palette-picker-block">
                <div>
                  <div className="settings-item-label">Color palette</div>
                  <div className="settings-item-desc">Personalize your ledger, cards, and chart colors</div>
                </div>
                <div className="palette-grid" role="group" aria-label="Color palette">
                  {palettes.map((item) => {
                    const isSelected = palette === item.id;
                    const swatches = isDarkMode ? item.swatches.dark : item.swatches.light;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className={`palette-option${isSelected ? " active" : ""}`}
                        onClick={() => setPalette(item.id)}
                        aria-pressed={isSelected}
                      >
                        <span className="palette-option-main">
                          <span className="palette-swatches" aria-hidden="true">
                            {swatches.map((hex, idx) => (
                              <span
                                key={idx}
                                className="palette-swatch"
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                          </span>
                          <span className="palette-meta">
                            <span className="palette-name" style={{ display: "block" }}>
                              {item.name}
                            </span>
                            <span className="palette-desc" style={{ display: "block" }}>
                              {item.description}
                            </span>
                          </span>
                        </span>
                        {isSelected && <Check size={15} className="palette-check" aria-hidden="true" />}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="settings-divider" />
              <div className="settings-row">
                <div>
                  <div className="settings-item-label">Display currency</div>
                  <div className="settings-item-desc">Symbol shown across ledger and reports</div>
                </div>
                <div style={{ width: "150px" }}>
                  <CustomDropdown
                    options={["$ USD", "€ EUR", "£ GBP", "₹ INR", "¥ JPY"]}
                    value={
                      currency === "$"
                        ? "$ USD"
                        : currency === "€"
                          ? "€ EUR"
                          : currency === "£"
                            ? "£ GBP"
                            : currency === "₹"
                              ? "₹ INR"
                              : "¥ JPY"
                    }
                    onChange={(val) => setCurrency(val.split(" ")[0])}
                  />
                </div>
              </div>
            </div>
          </motion.div>

          {/* Budget Allocation */}
          <motion.div variants={staggerItem} className="card card-static">
            <div className="settings-card-header">
              <DollarSign size={18} aria-hidden="true" />
              <h3>Budget allocation</h3>
            </div>
            <div className="settings-card-body">
              <div className="settings-row">
                <div>
                  <label htmlFor="settings-monthly-budget" className="settings-item-label">
                    Monthly spending cap
                  </label>
                  <div className="settings-item-desc">Overall target across all categories</div>
                </div>
                <div>
                  <div className="settings-input-group">
                    <span className="settings-input-prefix">{currency}</span>
                    <input
                      id="settings-monthly-budget"
                      type="number"
                      min="0"
                      value={monthlyBudget}
                      onChange={(e) => {
                        setMonthlyBudget(e.target.value);
                        setBudgetError("");
                      }}
                      style={{ width: "140px", paddingLeft: "30px", fontFamily: "var(--font-mono)" }}
                    />
                  </div>
                  {budgetError && <div className="field-error">{budgetError}</div>}
                </div>
              </div>

              <div className="settings-divider" />

              <div className="settings-row">
                <div>
                  <label htmlFor="settings-new-category" className="settings-item-label">
                    Custom categories
                  </label>
                  <div className="settings-item-desc">Add personal spending tags</div>
                </div>
                <div>
                  <div style={{ display: "flex", gap: "8px" }}>
                    <input
                      id="settings-new-category"
                      type="text"
                      placeholder="Category name"
                      value={newCatName}
                      onChange={(e) => {
                        setNewCatName(e.target.value);
                        if (catError) setCatError("");
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddCat();
                        }
                      }}
                      style={{ width: "150px" }}
                    />
                    <button type="button" onClick={handleAddCat} className="btn-secondary">
                      Add
                    </button>
                  </div>
                  {catError && <div className="field-error">{catError}</div>}
                </div>
              </div>

              <div className="settings-item-label">Per-category caps</div>
              <div className="category-budgets-grid">
                {categories.map((cat) => (
                  <div key={cat} className="category-budget-item">
                    <div className="category-budget-label">
                      <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                        <span aria-hidden="true">{getCategoryIcon(cat)}</span>
                        <span>{cat}</span>
                      </div>
                      {deleteCategory && (
                        <button
                          type="button"
                          onClick={() => setCategoryToDelete(cat)}
                          title={`Delete ${cat}`}
                          aria-label={`Delete category ${cat}`}
                          className="btn-action delete"
                          style={{ width: "34px", height: "34px", minHeight: "34px" }}
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                    <div className="settings-input-group">
                      <span className="settings-input-prefix">{currency}</span>
                      <input
                        type="number"
                        min="0"
                        aria-label={`${cat} monthly budget`}
                        value={categoryBudgets[cat] || ""}
                        onChange={(e) =>
                          setCategoryBudgets((prev) => ({
                            ...prev,
                            [cat]: e.target.value,
                          }))
                        }
                        placeholder="0"
                        style={{ paddingLeft: "30px", fontFamily: "var(--font-mono)" }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ marginTop: "12px", display: "flex", justifyContent: "flex-end" }}>
                <button
                  type="button"
                  onClick={handleSave}
                  className={isDirty ? "btn-primary" : "btn-secondary"}
                  disabled={!isDirty || isSaving}
                >
                  {isDirty ? (
                    <>
                      <Save size={16} aria-hidden="true" />
                      <span>{isSaving ? "Saving..." : "Save preferences"}</span>
                    </>
                  ) : (
                    <>
                      <Check size={16} aria-hidden="true" />
                      <span>Saved</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>

          {/* Alerts */}
          <motion.div variants={staggerItem} className="card card-static">
            <div className="settings-card-header">
              <Bell size={18} aria-hidden="true" />
              <h3>Budget alerts</h3>
            </div>
            <div className="settings-card-body">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px" }}>
                <div>
                  <label htmlFor="settings-threshold-range" className="settings-item-label">
                    Warning threshold
                  </label>
                  <div className="settings-item-desc">Notify when period spend crosses this share</div>
                </div>
                <span
                  className="font-mono-num"
                  style={{
                    background: "var(--primary-soft)",
                    color: "var(--primary)",
                    padding: "4px 12px",
                    borderRadius: "999px",
                    fontWeight: 700,
                    fontSize: "14px",
                  }}
                >
                  {alertThreshold}%
                </span>
              </div>
              <input
                id="settings-threshold-range"
                type="range"
                min="50"
                max="100"
                step="5"
                value={alertThreshold}
                onChange={(e) => setAlertThreshold(e.target.value)}
                style={{
                  width: "100%",
                  cursor: "pointer",
                  accentColor: "var(--primary)",
                  minHeight: "28px",
                  padding: 0,
                  border: "none",
                  background: "transparent",
                }}
              />
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", color: "var(--text-muted)", fontWeight: 600 }}>
                <span>Early (50%)</span>
                <span>Balanced (75%)</span>
                <span>Cap (100%)</span>
              </div>
            </div>
          </motion.div>

          {/* Export */}
          <motion.div variants={staggerItem} className="card card-static">
            <div className="settings-card-header">
              <Download size={18} aria-hidden="true" />
              <h3>Data export</h3>
            </div>
            <div className="settings-card-body">
              <div className="export-buttons">
                <button type="button" onClick={handleExportCSV} className="btn-primary btn-export">
                  <Download size={16} aria-hidden="true" />
                  <span>Export {formatPeriodLabel(month)}</span>
                </button>
                <button type="button" onClick={handleExportAll} className="btn-secondary btn-export">
                  <Download size={16} aria-hidden="true" />
                  <span>Full CSV archive</span>
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}

      <ConfirmDialog
        open={Boolean(categoryToDelete)}
        title="Delete category?"
        description={`Remove "${categoryToDelete}" from your categories list? Existing transactions keep their historical tag.`}
        confirmLabel="Delete category"
        onConfirm={async () => {
          const cat = categoryToDelete;
          setCategoryToDelete(null);
          const ok = await deleteCategory(cat);
          if (ok !== false) toast?.success(`Deleted category "${cat}"`);
        }}
        onCancel={() => setCategoryToDelete(null)}
      />

      <ConfirmDialog
        open={blocker.state === "blocked"}
        title="Leave without saving?"
        description="You have unsaved changes in Settings. Leaving now will discard them."
        confirmLabel="Discard & leave"
        cancelLabel="Stay on Settings"
        tone="warning"
        onConfirm={() => blocker.proceed?.()}
        onCancel={() => blocker.reset?.()}
      />
    </motion.div>
  );
}

export default Settings;
