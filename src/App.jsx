import { createBrowserRouter, RouterProvider, Outlet, useOutletContext, useLocation } from "react-router-dom";
import { useState, useEffect, useCallback, useRef } from "react";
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

function AppLayout() {
  const { currentUser } = useAuth();
  const location = useLocation();
  const toast = useToast();

  const [expenses, setExpenses] = useState([]);
  const [isExpensesLoaded, setIsExpensesLoaded] = useState(false);
  const [isSettingsLoaded, setIsSettingsLoaded] = useState(false);
  const [syncError, setSyncError] = useState("");
  const [syncNonce, setSyncNonce] = useState(0);

  const [category, setCategory] = useState("All");
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [budget, setBudget] = useState(0);
  const [categoryBudgets, setCategoryBudgets] = useState({});
  const [currency, setCurrency] = useState("₹");
  const [alertThreshold, setAlertThreshold] = useState(80);
  const hasCheckedRecurringRef = useRef(false);
  const [prevUser, setPrevUser] = useState(currentUser);

  if (currentUser !== prevUser) {
    setPrevUser(currentUser);
    if (!currentUser) {
      setBudget(0);
      setCategories(DEFAULT_CATEGORIES);
      setCategoryBudgets({});
      setExpenses([]);
      setIsExpensesLoaded(false);
      setIsSettingsLoaded(false);
      setSyncError("");
    }
  }

  useEffect(() => {
    if (!currentUser) {
      hasCheckedRecurringRef.current = false;
    }
  }, [currentUser]);

  const retrySync = useCallback(() => {
    setSyncError("");
    setSyncNonce((n) => n + 1);
  }, []);

  // Sync budget and categories from settings
  useEffect(() => {
    if (!currentUser) return;

    const q = query(collection(db, "settings"), where("userId", "==", currentUser.uid));

    const unsubscribe = onSnapshot(
      q,
      async (snapshot) => {
        setSyncError("");
        if (!snapshot.empty) {
          const docRef = doc(db, "settings", snapshot.docs[0].id);
          const data = snapshot.docs[0].data();
          setBudget(data.monthlyBudget || 0);
          setCategoryBudgets(data.categoryBudgets || {});
          setCurrency(data.currency || "₹");
          setAlertThreshold(data.alertThreshold || 80);

          if (data.categories) {
            const missingCategories = DEFAULT_CATEGORIES.filter((cat) => !data.categories.includes(cat));
            if (missingCategories.length > 0) {
              const updatedCategories = [...data.categories, ...missingCategories];
              setCategories(updatedCategories);
              try {
                await updateDoc(docRef, { categories: updatedCategories });
              } catch (err) {
                console.error("Failed to sync default categories", err);
              }
            } else {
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
        }
        setIsSettingsLoaded(true);
      },
      (error) => {
        console.error("Settings sync error:", error);
        setSyncError("Could not load your account settings. Check your connection and retry.");
        setIsSettingsLoaded(true);
      }
    );

    return unsubscribe;
  }, [currentUser, syncNonce]);

  const updateThreshold = async (newThreshold) => {
    if (!currentUser) return false;
    try {
      const q = query(collection(db, "settings"), where("userId", "==", currentUser.uid));
      const querySnapshot = await getDocs(q);

      if (querySnapshot.empty) {
        await addDoc(collection(db, "settings"), {
          userId: currentUser.uid,
          alertThreshold: Number(newThreshold),
          createdAt: Date.now(),
        });
      } else {
        const docRef = doc(db, "settings", querySnapshot.docs[0].id);
        await updateDoc(docRef, {
          alertThreshold: Number(newThreshold),
          updatedAt: Date.now(),
        });
      }
      return true;
    } catch (error) {
      console.error("Error updating threshold: ", error);
      toast?.error("Could not update alert threshold.");
      return false;
    }
  };

  const updateBudget = async (newBudget) => {
    if (!currentUser) return false;
    const prevBudget = budget;
    const numericBudget = Number(newBudget);
    setBudget(numericBudget);

    try {
      const q = query(collection(db, "settings"), where("userId", "==", currentUser.uid));
      const querySnapshot = await getDocs(q);

      if (querySnapshot.empty) {
        await addDoc(collection(db, "settings"), {
          userId: currentUser.uid,
          monthlyBudget: numericBudget,
          createdAt: Date.now(),
        });
      } else {
        const docRef = doc(db, "settings", querySnapshot.docs[0].id);
        await updateDoc(docRef, {
          monthlyBudget: numericBudget,
          updatedAt: Date.now(),
        });
      }
      return true;
    } catch (error) {
      console.error("Error updating budget: ", error);
      setBudget(prevBudget);
      toast?.error("Could not save budget update.");
      return false;
    }
  };

  const addCategory = async (newCategory) => {
    if (!currentUser || !newCategory) return false;
    if (categories.includes(newCategory)) return false;

    const prevCategories = categories;
    const updatedCategories = [...categories, newCategory];
    setCategories(updatedCategories);

    try {
      const q = query(collection(db, "settings"), where("userId", "==", currentUser.uid));
      const querySnapshot = await getDocs(q);

      if (querySnapshot.empty) {
        await addDoc(collection(db, "settings"), {
          userId: currentUser.uid,
          categories: updatedCategories,
          createdAt: Date.now(),
        });
      } else {
        const docRef = doc(db, "settings", querySnapshot.docs[0].id);
        await updateDoc(docRef, {
          categories: updatedCategories,
          updatedAt: Date.now(),
        });
      }
      return true;
    } catch (error) {
      console.error("Error adding category: ", error);
      setCategories(prevCategories);
      toast?.error("Could not save new category.");
      return false;
    }
  };

  const deleteCategory = async (categoryToDelete) => {
    if (!currentUser || !categoryToDelete) return false;

    const prevCategories = categories;
    const updatedCategories = categories.filter((c) => c !== categoryToDelete);
    setCategories(updatedCategories);

    try {
      const q = query(collection(db, "settings"), where("userId", "==", currentUser.uid));
      const querySnapshot = await getDocs(q);

      if (!querySnapshot.empty) {
        const docRef = doc(db, "settings", querySnapshot.docs[0].id);
        await updateDoc(docRef, {
          categories: updatedCategories,
          updatedAt: Date.now(),
        });
      }
      return true;
    } catch (error) {
      console.error("Error deleting category: ", error);
      setCategories(prevCategories);
      toast?.error("Could not delete category.");
      return false;
    }
  };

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
      },
      (error) => {
        console.error("Expenses sync error:", error);
        setSyncError("Could not sync your transactions. Check your connection and retry.");
        setIsExpensesLoaded(true);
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
    if (!currentUser || expenses.length === 0 || hasCheckedRecurringRef.current) return;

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
  }, [expenses, currentUser, addExpense]);

  const editExpense = async (id, updatedData) => {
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
  };

  const deleteExpense = async (id) => {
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
  };

  const deleteMultipleExpenses = async (ids) => {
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
  };

  const deleteAllExpenses = async () => {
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
  };

  return (
    <div className={currentUser ? "app-container" : ""}>
      <RouteSeo />
      {currentUser && <Sidebar />}
      {currentUser && <AIAssistant expenses={expenses} addExpense={addExpense} currency={currency} />}

      <main className={currentUser ? "main-content" : ""}>
        <AnimatedPage key={location.pathname}>
          <Outlet
            context={{
              expenses,
              isExpensesLoaded,
              isSettingsLoaded,
              syncError,
              retrySync,
              month,
              setMonth,
              budget,
              updateBudget,
              updateThreshold,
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
            }}
          />
        </AnimatedPage>
      </main>
    </div>
  );
}

function HomeRoute() {
  const { currentUser } = useAuth();
  const context = useOutletContext();
  return currentUser ? (
    <ProtectedRoute>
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
          <ProtectedRoute>
            <ExpensesRoute />
          </ProtectedRoute>
        ),
      },
      {
        path: "reports",
        element: (
          <ProtectedRoute>
            <ReportsRoute />
          </ProtectedRoute>
        ),
      },
      {
        path: "settings",
        element: (
          <ProtectedRoute>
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
