import { createBrowserRouter, RouterProvider, Outlet, useOutletContext, useLocation } from "react-router-dom";
import { lazy, Suspense, useState, useEffect, useCallback, useRef, useMemo } from "react";
import ExoVaultLoader from "./components/ExoVaultLoader";
import Sidebar from "./components/Sidebar";
import AIAssistant from "./components/AIAssistant";
import RouteSeo from "./components/RouteSeo";
import VerifyEmailBanner from "./components/VerifyEmailBanner";
import OnboardingWizard from "./components/OnboardingWizard";
import Dashboard from "./pages/Dashboard";
import Expenses from "./pages/Expenses";
import Reports from "./pages/Reports";
import Settings from "./pages/Settings";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import NotFound from "./pages/NotFound";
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
  setDoc,
  deleteDoc,
  doc,
  updateDoc,
  getDocs,
  writeBatch,
} from "firebase/firestore";
import AnimatedPage from "./components/AnimatedPage";
import VaultFooter from "./components/VaultFooter";
import { readCachedSettings, writeCachedSettings, clearCachedSettings } from "./utils/dataCache";
import { DEFAULT_CATEGORIES } from "./utils/categories";
import { getLocalMonth } from "./utils/dateUtils";
import { getDueRecurringExpenses } from "./utils/recurring";
import { INCOME_CATEGORIES, isIncome } from "./utils/transactionTypes";
import "./App.css";
import "./styles/Auth.css";
import "./styles/app-shell.css";
import "./styles/studio.css";
import "./styles/vault.css";

// Signed-in users never need the landing page or its scroll libraries.
const Landing = lazy(() => import("./pages/Landing"));

const MAX_BATCH_SIZE = 500;

async function deleteInBatches(refs) {
  for (let i = 0; i < refs.length; i += MAX_BATCH_SIZE) {
    const batch = writeBatch(db);
    refs.slice(i, i + MAX_BATCH_SIZE).forEach((ref) => batch.delete(ref));
    await batch.commit();
  }
}

function AppLayout() {
  const { currentUser, loading: authLoading, authHint } = useAuth();
  const location = useLocation();
  const toast = useToast();

  const effectiveUid = currentUser?.uid || (authLoading ? authHint?.uid : null);
  const initialCachedSettings = useMemo(() => readCachedSettings(effectiveUid), [effectiveUid]);

  // Every entry, spending and income alike, as Firestore holds them.
  const [transactions, setTransactions] = useState([]);
  const expenses = useMemo(() => transactions.filter((t) => !isIncome(t)), [transactions]);
  const incomes = useMemo(() => transactions.filter(isIncome), [transactions]);
  const [isExpensesLoaded, setIsExpensesLoaded] = useState(false);
  const [isServerSynced, setIsServerSynced] = useState(false);
  const [isSettingsLoaded, setIsSettingsLoaded] = useState(false);
  // Whether the server (not just the offline cache) has confirmed if a settings document exists.
  const [settingsServerState, setSettingsServerState] = useState("unknown"); // unknown | exists | missing
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState("");
  const [syncNonce, setSyncNonce] = useState(0);

  const [category, setCategory] = useState("All");
  const [month, setMonth] = useState(getLocalMonth);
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
      setTransactions([]);
      setIsExpensesLoaded(false);
      setSettingsServerState("unknown");
      setIsServerSynced(false);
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
      { includeMetadataChanges: true },
      async (snapshot) => {
        setSyncError("");
        if (!snapshot.metadata.fromCache) {
          setSettingsServerState(snapshot.empty ? "missing" : "exists");
        }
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
              // Keep "Other" at the end of the list.
              resolvedCategories = [...data.categories.filter((cat) => cat !== "Other"), ...missingCategories.filter((cat) => cat !== "Other"), "Other"];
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

    let isFirstSnapshot = true;
    const unsubscribe = onSnapshot(
      q,
      { includeMetadataChanges: true },
      (snapshot) => {
        if (!snapshot.metadata.fromCache) setIsServerSynced(true);

        // Metadata-only events carry no new data, so skip the re-render.
        if (!isFirstSnapshot && snapshot.docChanges().length === 0) return;
        isFirstSnapshot = false;

        setSyncError("");
        const expensesData = snapshot.docs
          .map((docSnap) => ({
            ...docSnap.data(),
            id: docSnap.id,
          }))
          .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));

        setTransactions(expensesData);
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

  // Firestore applies each write to the snapshot listener above immediately and undoes just
  // that write if the server rejects it, so these need no optimistic state of their own.
  const addExpense = useCallback(
    async (expense) => {
      if (!currentUser) return false;
      const { id: _ignored, ...payload } = expense;

      try {
        await addDoc(collection(db, "expenses"), {
          ...payload,
          userId: currentUser.uid,
          createdAt: Date.now(),
        });
        return true;
      } catch (error) {
        console.error("Error adding expense: ", error);
        toast?.error("Failed to save transaction. Please try again.");
        return false;
      }
    },
    [currentUser, toast]
  );

  // Adds this month's recurring expenses once per session. Waits for server data, because a
  // stale offline cache could be missing entries another device has already created.
  useEffect(() => {
    if (!currentUser || !isServerSynced || transactions.length === 0 || hasCheckedRecurringRef.current) return;
    hasCheckedRecurringRef.current = true;

    getDueRecurringExpenses(transactions, currentUser.uid).forEach(({ id, data }) => {
      // The ID is the same in every tab and device, so simultaneous runs cannot duplicate it.
      setDoc(doc(db, "expenses", id), {
        ...data,
        userId: currentUser.uid,
        createdAt: Date.now(),
      }).catch((error) => {
        // Also reached when another tab created it first: the rules reject the overwrite.
        console.warn("Recurring expense was not added:", error);
      });
    });
  }, [transactions, currentUser, isServerSynced]);

  const editExpense = useCallback(
    async (id, updatedData) => {
      if (!currentUser) return false;

      try {
        await updateDoc(doc(db, "expenses", id), {
          ...updatedData,
          updatedAt: Date.now(),
        });
        return true;
      } catch (error) {
        console.error("Error updating expense: ", error);
        toast?.error("Failed to update transaction. Changes reverted.");
        return false;
      }
    },
    [currentUser, toast]
  );

  const deleteExpense = useCallback(
    async (id) => {
      if (!currentUser) return false;

      try {
        await deleteDoc(doc(db, "expenses", id));
        return true;
      } catch (error) {
        console.error("Error deleting expense: ", error);
        toast?.error("Failed to delete transaction. Restored.");
        return false;
      }
    },
    [currentUser, toast]
  );

  const deleteMultipleExpenses = useCallback(
    async (ids) => {
      if (!currentUser || !ids || ids.length === 0) return false;

      try {
        await deleteInBatches(ids.map((id) => doc(db, "expenses", id)));
        return true;
      } catch (error) {
        console.error("Error deleting multiple expenses: ", error);
        toast?.error("Bulk delete did not finish. Anything still listed was not deleted.");
        return false;
      }
    },
    [currentUser, toast]
  );

  const deleteAllExpenses = useCallback(async () => {
    if (!currentUser) return false;

    try {
      const q = query(collection(db, "expenses"), where("userId", "==", currentUser.uid));
      const querySnapshot = await getDocs(q);
      await deleteInBatches(querySnapshot.docs.map((docSnap) => docSnap.ref));
      return true;
    } catch (error) {
      console.error("Error deleting all expenses: ", error);
      toast?.error("Could not clear everything. Anything still listed was not deleted.");
      return false;
    }
  }, [currentUser, toast]);

  const [hasFinishedOnboarding, setHasFinishedOnboarding] = useState(false);

  /**
   * Saves many entries at once (CSV import). Expense categories that do not exist yet are added
   * to the user's list first. Returns the number saved, or false if nothing could be saved.
   */
  const importTransactions = useCallback(
    async (entries, newCategories = []) => {
      if (!currentUser || entries.length === 0) return false;

      try {
        const toAdd = newCategories.filter((cat) => !categories.includes(cat));
        if (toAdd.length > 0) {
          const updatedCategories = [...categories, ...toAdd];
          await upsertSettingsFields({ categories: updatedCategories });
          setCategories(updatedCategories);
        }

        const now = Date.now();
        for (let i = 0; i < entries.length; i += MAX_BATCH_SIZE) {
          const batch = writeBatch(db);
          entries.slice(i, i + MAX_BATCH_SIZE).forEach((entry, index) => {
            const ref = doc(collection(db, "expenses"));
            batch.set(ref, {
              ...entry,
              userId: currentUser.uid,
              // Keeps the file's order when entries share a date.
              createdAt: now + i + index,
            });
          });
          await batch.commit();
        }
        return entries.length;
      } catch (error) {
        console.error("Error importing transactions:", error);
        toast?.error("Import did not finish. Anything already listed was saved.");
        return false;
      }
    },
    [currentUser, categories, upsertSettingsFields, toast]
  );

  /** Removes every document the user owns. Used when the account is deleted. */
  const deleteAccountData = useCallback(async () => {
    if (!currentUser) return;
    // The account is going away: an empty account must not open the new-user setup meanwhile.
    setHasFinishedOnboarding(true);
    const owned = (name) => getDocs(query(collection(db, name), where("userId", "==", currentUser.uid)));
    const [transactionSnap, settingsSnap] = await Promise.all([owned("expenses"), owned("settings")]);
    await deleteInBatches([...transactionSnap.docs, ...settingsSnap.docs].map((d) => d.ref));
    clearCachedSettings(currentUser.uid);
  }, [currentUser]);

  // New accounts get a short setup. Waits for the server, so an existing user on a new device
  // (whose offline cache starts empty) never sees it, and skips anyone who already has entries.
  const shouldShowOnboarding =
    Boolean(currentUser) &&
    !hasFinishedOnboarding &&
    !syncError &&
    settingsServerState === "missing" &&
    isServerSynced &&
    transactions.length === 0;

  const finishOnboarding = useCallback(
    async (choices) => {
      const ok = await saveSettings({
        monthlyBudget: choices.monthlyBudget,
        currency: choices.currency,
        categories: choices.categories,
        categoryBudgets: {},
        alertThreshold: 80,
      });
      if (ok) setHasFinishedOnboarding(true);
      else toast?.error("Could not save your setup. Please try again.");
      return ok;
    },
    [saveSettings, toast]
  );

  // The page appears as the loader's door opens, slightly before the loader itself is gone.
  const [isAppVisible, setIsAppVisible] = useState(false);
  const [isLoaderDone, setIsLoaderDone] = useState(false);

  const outletContext = useMemo(
    () => ({
      isAppVisible,
      expenses,
      incomes,
      incomeCategories: INCOME_CATEGORIES,
      importTransactions,
      deleteAccountData,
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
      incomes,
      importTransactions,
      deleteAccountData,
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
      isAppVisible,
    ]
  );

  const isAuthPage = location.pathname === "/login" || location.pathname === "/signup";
  const showAppShell = !isAuthPage && Boolean(currentUser || (authLoading && authHint));

  const isInitialDataReady = useMemo(() => {
    if (authLoading) return false;
    if (!currentUser) return true;
    return Boolean((isExpensesLoaded && isSettingsLoaded) || syncError);
  }, [authLoading, currentUser, isExpensesLoaded, isSettingsLoaded, syncError]);

  return (
    <>
      {!isLoaderDone && (
        <ExoVaultLoader
          isReady={isInitialDataReady}
          authLoading={authLoading}
          error={syncError}
          onRetry={retrySync}
          onOpen={() => setIsAppVisible(true)}
          onComplete={() => setIsLoaderDone(true)}
        />
      )}

      <div
        className={showAppShell ? "app-container" : ""}
        style={{ visibility: isAppVisible ? "visible" : "hidden" }}
      >
        <RouteSeo />
        {showAppShell && <Sidebar />}
        {showAppShell && currentUser && (
          <AIAssistant expenses={expenses} addExpense={addExpense} categories={categories} currency={currency} />
        )}

        <main className={showAppShell ? "main-content" : ""}>
          {showAppShell && currentUser && <VerifyEmailBanner />}
          <AnimatedPage>
            <Outlet context={outletContext} />
          </AnimatedPage>
        </main>
        {showAppShell && <VaultFooter />}

        {isAppVisible && shouldShowOnboarding && (
          <OnboardingWizard
            email={currentUser.email || ""}
            defaultCategories={DEFAULT_CATEGORIES}
            onFinish={finishOnboarding}
          />
        )}
      </div>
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
    <Suspense fallback={null}>
      <Landing isReady={context.isAppVisible} />
    </Suspense>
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
      { path: "*", element: <NotFound /> },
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
