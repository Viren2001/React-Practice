import { createBrowserRouter, RouterProvider, Outlet, useOutletContext, useLocation } from "react-router-dom";
import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { motion } from "framer-motion";
import ExoVaultLoader from "./components/ExoVaultLoader";
import Sidebar from "./components/Sidebar";
import AIAssistant from "./components/AIAssistant";
import RouteSeo from "./components/RouteSeo";
import Dashboard from "./pages/Dashboard";
import Expenses from "./pages/Expenses";
import Reports from "./pages/Reports";
import Settings from "./pages/Settings";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Landing from "./pages/Landing";
import ProtectedRoute from "./components/ProtectedRoute";
import { PageRouteSkeleton } from "./components/Skeleton";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { ThemeProvider } from "./contexts/ThemeContext";
import { ToastProvider, useToast } from "./contexts/ToastContext";
import { db } from "./firebase";
import {
  collection,
  query,
  where,
  onSnapshot,
  addDoc,
  deleteDoc,
  doc,
  updateDoc,
  getDocs,
  writeBatch,
} from "firebase/firestore";
import AnimatedPage from "./components/AnimatedPage";
import { readCachedSettings, writeCachedSettings, clearCachedSettings } from "./utils/dataCache";
import "./App.css";
import "./styles/Auth.css";
import "./styles/app-shell.css";

const DEFAULT_CATEGORIES = [
  "Food",
  "Transport",
  "Shopping",
  "Bills",
  "Entertainment",
  "Health",
  "Education",
  "Housing",
  "Work",
  "Other",
];

function getInitialMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function AppLayout() {
  const { currentUser, loading: authLoading, authHint } = useAuth();
  const location = useLocation();
  const toast = useToast();

  const effectiveUid = currentUser?.uid || (authLoading ? authHint?.uid : null);
  const initialCachedSettings = useMemo(() => readCachedSettings(effectiveUid), [effectiveUid]);

  const [expenses, setExpenses] = useState([]);
  const [isExpensesLoaded, setIsExpensesLoaded] = useState(false);
  const [isSettingsLoaded, setIsSettingsLoaded] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState("");
  const [syncNonce, setSyncNonce] = useState(0);

  const [category, setCategory] = useState("All");
  const [month, setMonth] = useState(getInitialMonth);
  const [settingsDocId, setSettingsDocId] = useState(() => initialCachedSettings?.settingsDocId ?? null);
  const [categories, setCategories] = useState(
    () => initialCachedSettings?.categories || DEFAULT_CATEGORIES
  );
  const [budget, setBudget] = useState(() => Number(initialCachedSettings?.monthlyBudget || 0));
  const [categoryBudgets, setCategoryBudgets] = useState(
    () => initialCachedSettings?.categoryBudgets || {}
  );
  const [currency, setCurrency] = useState(() => initialCachedSettings?.currency || "₹");
  const [alertThreshold, setAlertThreshold] = useState(
    () => Number(initialCachedSettings?.alertThreshold || 80)
  );

  const hasCheckedRecurringRef = useRef(false);
  const [prevUser, setPrevUser] = useState(currentUser);
  const settingsDocIdRef = useRef(settingsDocId);

  if (currentUser !== prevUser) {
    setPrevUser(currentUser);
    if (prevUser && !currentUser && !authLoading) {
      clearCachedSettings(prevUser.uid);
      setSettingsDocId(null);
      setBudget(0);
      setCategories(DEFAULT_CATEGORIES);
      setCategoryBudgets({});
      setCurrency("₹");
      setAlertThreshold(80);
      setExpenses([]);
      setIsExpensesLoaded(false);
      setIsSettingsLoaded(false);
      setIsSyncing(false);
      setSyncError("");
    }
  }

  useEffect(() => {
    settingsDocIdRef.current = settingsDocId;
  }, [settingsDocId]);

  useEffect(() => {
    if (!currentUser && !authLoading) {
      hasCheckedRecurringRef.current = false;
    }
  }, [currentUser, authLoading]);

  const retrySync = useCallback(() => {
    setSyncError("");
    setIsSyncing(true);
    setSyncNonce((n) => n + 1);
  }, []);

  // Sync budget, currency, alert threshold, and categories from Firestore settings
  useEffect(() => {
    if (!currentUser) return;

    const q = query(collection(db, "settings"), where("userId", "==", currentUser.uid));

    const unsubscribe = onSnapshot(
      q,
      async (snapshot) => {
        setSyncError("");
        if (!snapshot.empty) {
          const docSnap = snapshot.docs[0];
          const docRef = doc(db, "settings", docSnap.id);
          const data = docSnap.data();

          const nextBudget = Number(data.monthlyBudget || 0);
          const nextCatBudgets = data.categoryBudgets || {};
          const nextCurrency = data.currency || "₹";
          const nextThreshold = Number(data.alertThreshold || 80);

          setSettingsDocId(docSnap.id);
          setBudget(nextBudget);
          setCategoryBudgets(nextCatBudgets);
          setCurrency(nextCurrency);
          setAlertThreshold(nextThreshold);

          let resolvedCategories = DEFAULT_CATEGORIES;
          if (data.categories) {
            const missingCategories = DEFAULT_CATEGORIES.filter((cat) => !data.categories.includes(cat));
            if (missingCategories.length > 0) {
              resolvedCategories = [...data.categories, ...missingCategories];
              setCategories(resolvedCategories);
              try {
                await updateDoc(docRef, { categories: resolvedCategories });
              } catch (err) {
                console.error("Failed to sync default categories", err);
              }
            } else {
              resolvedCategories = data.categories;
              setCategories(data.categories);
            }
          } else {
            setCategories(DEFAULT_CATEGORIES);
            try {
              await updateDoc(docRef, { categories: DEFAULT_CATEGORIES });
            } catch (err) {
              console.error("Failed to initialize categories", err);
            }
          }

          writeCachedSettings(currentUser.uid, {
            settingsDocId: docSnap.id,
            monthlyBudget: nextBudget,
            categoryBudgets: nextCatBudgets,
            currency: nextCurrency,
            alertThreshold: nextThreshold,
            categories: resolvedCategories,
          });
        }
        setIsSettingsLoaded(true);
        setIsSyncing(false);
      },
      (error) => {
        console.error("Settings sync error:", error);
        setSyncError("Could not load your account settings. Check your connection and retry.");
        setIsSettingsLoaded(true);
        setIsSyncing(false);
      }
    );

    return unsubscribe;
  }, [currentUser, syncNonce]);

  const upsertSettingsFields = useCallback(
    async (fields) => {
      if (!currentUser) return false;
      const existingDocId = settingsDocIdRef.current;
      if (existingDocId) {
        await updateDoc(doc(db, "settings", existingDocId), {
          ...fields,
          updatedAt: Date.now(),
        });
        return existingDocId;
      }

      const q = query(collection(db, "settings"), where("userId", "==", currentUser.uid));
      const querySnapshot = await getDocs(q);
      if (querySnapshot.empty) {
        const created = await addDoc(collection(db, "settings"), {
          userId: currentUser.uid,
          ...fields,
          createdAt: Date.now(),
        });
        setSettingsDocId(created.id);
        return created.id;
      }

      const docId = querySnapshot.docs[0].id;
      setSettingsDocId(docId);
      await updateDoc(doc(db, "settings", docId), {
        ...fields,
        updatedAt: Date.now(),
      });
      return docId;
    },
    [currentUser]
  );

  const saveSettings = useCallback(
    async (nextSettings) => {
      if (!currentUser) return false;
      const payload = {
        userId: currentUser.uid,
        monthlyBudget: Number(nextSettings.monthlyBudget || 0),
        categoryBudgets: nextSettings.categoryBudgets || {},
        alertThreshold: Number(nextSettings.alertThreshold || 80),
        currency: nextSettings.currency || "₹",
        categories: nextSettings.categories || categories,
      };

      try {
        const docId = await upsertSettingsFields(payload);
        setBudget(payload.monthlyBudget);
        setCategoryBudgets(payload.categoryBudgets);
        setAlertThreshold(payload.alertThreshold);
        setCurrency(payload.currency);
        setCategories(payload.categories);
        writeCachedSettings(currentUser.uid, {
          settingsDocId: docId,
          ...payload,
        });
        return true;
      } catch (error) {
        console.error("Error saving settings:", error);
        return false;
      }
    },
    [currentUser, categories, upsertSettingsFields]
  );

  const updateThreshold = useCallback(
    async (newThreshold) => {
      if (!currentUser) return false;
      const numeric = Number(newThreshold);
      try {
        await upsertSettingsFields({ alertThreshold: numeric });
        setAlertThreshold(numeric);
        return true;
      } catch (error) {
        console.error("Error updating threshold: ", error);
        toast?.error("Could not update alert threshold.");
        return false;
      }
    },
    [currentUser, upsertSettingsFields, toast]
  );

  const updateBudget = useCallback(
    async (newBudget) => {
      if (!currentUser) return false;
      const prevBudget = budget;
      const numericBudget = Number(newBudget);
      setBudget(numericBudget);

      try {
        await upsertSettingsFields({ monthlyBudget: numericBudget });
        return true;
      } catch (error) {
        console.error("Error updating budget: ", error);
        setBudget(prevBudget);
        toast?.error("Could not save budget update.");
        return false;
      }
    },
    [currentUser, budget, upsertSettingsFields, toast]
  );

  const addCategory = useCallback(
    async (newCategory) => {
      if (!currentUser || !newCategory) return false;
      if (categories.includes(newCategory)) return false;

      const prevCategories = categories;
      const updatedCategories = [...categories, newCategory];
      setCategories(updatedCategories);

      try {
        await upsertSettingsFields({ categories: updatedCategories });
        return true;
      } catch (error) {
        console.error("Error adding category: ", error);
        setCategories(prevCategories);
        toast?.error("Could not save new category.");
        return false;
      }
    },
    [currentUser, categories, upsertSettingsFields, toast]
  );

  const deleteCategory = useCallback(
    async (categoryToDelete) => {
      if (!currentUser || !categoryToDelete) return false;

      const prevCategories = categories;
      const updatedCategories = categories.filter((c) => c !== categoryToDelete);
      setCategories(updatedCategories);

      try {
        await upsertSettingsFields({ categories: updatedCategories });
        return true;
      } catch (error) {
        console.error("Error deleting category: ", error);
        setCategories(prevCategories);
        toast?.error("Could not delete category.");
        return false;
      }
    },
    [currentUser, categories, upsertSettingsFields, toast]
  );

  useEffect(() => {
    if (!currentUser) return;

    const q = query(collection(db, "expenses"), where("userId", "==", currentUser.uid));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        setSyncError("");
        const expensesData = snapshot.docs
          .map((docSnap) => ({
            ...docSnap.data(),
            id: docSnap.id,
          }))
          .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));

        setExpenses(expensesData);
        setIsExpensesLoaded(true);
        setIsSyncing(false);
      },
      (error) => {
        console.error("Expenses sync error:", error);
        setSyncError("Could not sync your transactions. Check your connection and retry.");
        setIsExpensesLoaded(true);
        setIsSyncing(false);
      }
    );

    return unsubscribe;
  }, [currentUser, syncNonce]);

  const addExpense = useCallback(
    async (expense) => {
      if (!currentUser) return false;
      const tempId = `temp-${Date.now()}`;
      const optimisticEntry = {
        ...expense,
        id: tempId,
        userId: currentUser.uid,
        createdAt: Date.now(),
      };
      setExpenses((prev) => [...prev, optimisticEntry]);

      try {
        const { id: _ignored, ...payload } = expense;
        await addDoc(collection(db, "expenses"), {
          ...payload,
          userId: currentUser.uid,
          createdAt: optimisticEntry.createdAt,
        });
        return true;
      } catch (error) {
        console.error("Error adding expense: ", error);
        setExpenses((prev) => prev.filter((item) => item.id !== tempId));
        toast?.error("Failed to save transaction. Please try again.");
        return false;
      }
    },
    [currentUser, toast]
  );

  // Recurring expenses check: Runs once per session when expenses are loaded
  useEffect(() => {
    if (!currentUser || !isExpensesLoaded || expenses.length === 0 || hasCheckedRecurringRef.current) return;

    const currentMonth = new Date().toISOString().slice(0, 7);
    const recurringTemplates = expenses.filter((exp) => exp.isRecurring);
    const uniqueTemplatesMap = new Map();

    recurringTemplates.forEach((exp) => {
      const key = `${exp.name}-${exp.category}-${exp.amount}`;
      if (!uniqueTemplatesMap.has(key)) {
        uniqueTemplatesMap.set(key, exp);
      }
    });

    uniqueTemplatesMap.forEach(async (tmpl) => {
      const existsInCurrentMonth = expenses.some(
        (exp) =>
          exp.name === tmpl.name &&
          exp.category === tmpl.category &&
          exp.amount === tmpl.amount &&
          exp.date?.slice(0, 7) === currentMonth
      );

      if (!existsInCurrentMonth) {
        const day = tmpl.date?.slice(8, 10) || "01";
        const newDate = `${currentMonth}-${day}`;

        await addExpense({
          name: tmpl.name,
          amount: tmpl.amount,
          category: tmpl.category,
          date: newDate,
          isRecurring: true,
          isAutoGenerated: true,
        });
      }
    });

    hasCheckedRecurringRef.current = true;
  }, [expenses, currentUser, isExpensesLoaded, addExpense]);

  const editExpense = useCallback(
    async (id, updatedData) => {
      if (!currentUser) return false;
      const prevExpenses = expenses;
      setExpenses((prev) =>
        prev.map((exp) => (exp.id === id ? { ...exp, ...updatedData, updatedAt: Date.now() } : exp))
      );

      try {
        const docRef = doc(db, "expenses", id);
        await updateDoc(docRef, {
          ...updatedData,
          updatedAt: Date.now(),
        });
        return true;
      } catch (error) {
        console.error("Error updating expense: ", error);
        setExpenses(prevExpenses);
        toast?.error("Failed to update transaction. Changes reverted.");
        return false;
      }
    },
    [currentUser, expenses, toast]
  );

  const deleteExpense = useCallback(
    async (id) => {
      if (!currentUser) return false;
      const prevExpenses = expenses;
      setExpenses((prev) => prev.filter((exp) => exp.id !== id));

      try {
        await deleteDoc(doc(db, "expenses", id));
        return true;
      } catch (error) {
        console.error("Error deleting expense: ", error);
        setExpenses(prevExpenses);
        toast?.error("Failed to delete transaction. Restored.");
        return false;
      }
    },
    [currentUser, expenses, toast]
  );

  const deleteMultipleExpenses = useCallback(
    async (ids) => {
      if (!currentUser || !ids || ids.length === 0) return false;
      const prevExpenses = expenses;
      const idSet = new Set(ids);
      setExpenses((prev) => prev.filter((exp) => !idSet.has(exp.id)));

      try {
        const batch = writeBatch(db);
        ids.forEach((id) => {
          batch.delete(doc(db, "expenses", id));
        });
        await batch.commit();
        return true;
      } catch (error) {
        console.error("Error deleting multiple expenses: ", error);
        setExpenses(prevExpenses);
        toast?.error("Bulk delete failed. Transactions restored.");
        return false;
      }
    },
    [currentUser, expenses, toast]
  );

  const deleteAllExpenses = useCallback(async () => {
    if (!currentUser) return false;
    const prevExpenses = expenses;
    setExpenses([]);

    try {
      const q = query(collection(db, "expenses"), where("userId", "==", currentUser.uid));
      const querySnapshot = await getDocs(q);
      const batch = writeBatch(db);
      querySnapshot.forEach((docSnap) => {
        batch.delete(docSnap.ref);
      });
      await batch.commit();
      return true;
    } catch (error) {
      console.error("Error deleting all expenses: ", error);
      setExpenses(prevExpenses);
      toast?.error("Could not clear transactions. Restored.");
      return false;
    }
  }, [currentUser, expenses, toast]);

  const outletContext = useMemo(
    () => ({
      expenses,
      isExpensesLoaded,
      isSettingsLoaded,
      isSyncing,
      syncError,
      retrySync,
      month,
      setMonth,
      budget,
      updateBudget,
      updateThreshold,
      saveSettings,
      settingsDocId,
      categoryBudgets,
      currency,
      alertThreshold,
      addExpense,
      editExpense,
      deleteExpense,
      deleteMultipleExpenses,
      deleteAllExpenses,
      categories,
      addCategory,
      deleteCategory,
      category,
      setCategory,
    }),
    [
      expenses,
      isExpensesLoaded,
      isSettingsLoaded,
      isSyncing,
      syncError,
      retrySync,
      month,
      budget,
      updateBudget,
      updateThreshold,
      saveSettings,
      settingsDocId,
      categoryBudgets,
      currency,
      alertThreshold,
      addExpense,
      editExpense,
      deleteExpense,
      deleteMultipleExpenses,
      deleteAllExpenses,
      categories,
      addCategory,
      deleteCategory,
      category,
    ]
  );

  const isAuthPage = location.pathname === "/login" || location.pathname === "/signup";
  const showAppShell = !isAuthPage && Boolean(currentUser || (authLoading && authHint));

  const [hasCompletedInitialLoad, setHasCompletedInitialLoad] = useState(false);

  const isInitialDataReady = useMemo(() => {
    if (authLoading) return false;
    if (!currentUser) return true;
    return Boolean((isExpensesLoaded && isSettingsLoaded) || syncError);
  }, [authLoading, currentUser, isExpensesLoaded, isSettingsLoaded, syncError]);

  return (
    <>
      {!hasCompletedInitialLoad && (
        <ExoVaultLoader
          isReady={isInitialDataReady}
          authLoading={authLoading}
          error={syncError}
          onRetry={retrySync}
          onComplete={() => setHasCompletedInitialLoad(true)}
        />
      )}

      <motion.div
        className={showAppShell ? "app-container" : ""}
        initial={false}
        animate={
          hasCompletedInitialLoad
            ? { opacity: 1, y: 0 }
            : { opacity: 0, y: 10 }
        }
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        style={{
          visibility: hasCompletedInitialLoad ? "visible" : "hidden",
        }}
      >
        <RouteSeo />
        {showAppShell && <Sidebar />}
        {showAppShell && currentUser && (
          <AIAssistant expenses={expenses} addExpense={addExpense} currency={currency} />
        )}

        <main className={showAppShell ? "main-content" : ""}>
          <AnimatedPage>
            <Outlet context={outletContext} />
          </AnimatedPage>
        </main>
      </motion.div>
    </>
  );
}

function HomeRoute() {
  const { currentUser, loading: authLoading, authHint } = useAuth();
  const context = useOutletContext();
  const shouldShowDashboard = Boolean(currentUser || (authLoading && authHint));

  return shouldShowDashboard ? (
    <ProtectedRoute fallback={<PageRouteSkeleton route="/" />}>
      <Dashboard {...context} />
    </ProtectedRoute>
  ) : (
    <Landing />
  );
}

function ExpensesRoute() {
  const context = useOutletContext();
  return <Expenses {...context} />;
}

function ReportsRoute() {
  const context = useOutletContext();
  return <Reports {...context} />;
}

function SettingsRoute() {
  const context = useOutletContext();
  return <Settings {...context} />;
}

const router = createBrowserRouter([
  {
    path: "/",
    element: <AppLayout />,
    children: [
      { index: true, element: <HomeRoute /> },
      {
        path: "expenses",
        element: (
          <ProtectedRoute fallback={<PageRouteSkeleton route="/expenses" />}>
            <ExpensesRoute />
          </ProtectedRoute>
        ),
      },
      {
        path: "reports",
        element: (
          <ProtectedRoute fallback={<PageRouteSkeleton route="/reports" />}>
            <ReportsRoute />
          </ProtectedRoute>
        ),
      },
      {
        path: "settings",
        element: (
          <ProtectedRoute fallback={<PageRouteSkeleton route="/settings" />}>
            <SettingsRoute />
          </ProtectedRoute>
        ),
      },
      { path: "login", element: <Login /> },
      { path: "signup", element: <Signup /> },
    ],
  },
]);

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ToastProvider>
          <RouterProvider router={router} />
        </ToastProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
