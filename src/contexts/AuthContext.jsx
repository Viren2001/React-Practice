import React, { createContext, useContext, useEffect, useState, useMemo, useCallback } from "react";
import { auth } from "../firebase";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
} from "firebase/auth";

const AUTH_HINT_KEY = "exovault_auth_hint";

function readAuthHint() {
  try {
    const raw = localStorage.getItem(AUTH_HINT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.uid === "string") {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function writeAuthHint(user) {
  try {
    if (user) {
      localStorage.setItem(
        AUTH_HINT_KEY,
        JSON.stringify({ uid: user.uid, email: user.email || "" })
      );
    } else {
      localStorage.removeItem(AUTH_HINT_KEY);
    }
  } catch {
    // Ignore storage access errors (private browsing / disabled storage)
  }
}

const AuthContext = createContext();

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(() => auth?.currentUser ?? null);
  const [loading, setLoading] = useState(() => !auth?.currentUser);
  const [authHint, setAuthHint] = useState(() => readAuthHint());

  const signup = useCallback((email, password) => {
    return createUserWithEmailAndPassword(auth, email, password);
  }, []);

  const login = useCallback((email, password) => {
    return signInWithEmailAndPassword(auth, email, password);
  }, []);

  const logout = useCallback(async () => {
    writeAuthHint(null);
    setAuthHint(null);
    return signOut(auth);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      writeAuthHint(user);
      setAuthHint(user ? { uid: user.uid, email: user.email || "" } : null);
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const value = useMemo(
    () => ({
      currentUser,
      loading,
      authHint,
      login,
      signup,
      logout,
    }),
    [currentUser, loading, authHint, login, signup, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
