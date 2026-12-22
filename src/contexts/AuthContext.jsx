import React, { createContext, useContext, useEffect, useState, useMemo, useCallback } from "react";
import { auth } from "../firebase";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  sendEmailVerification,
  GoogleAuthProvider,
  signInWithPopup,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  EmailAuthProvider,
  updatePassword,
  deleteUser,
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

/** True when the account signs in with an email and password (not only with Google). */
export const hasPasswordSignIn = (user) =>
  Boolean(user?.providerData?.some((p) => p.providerId === "password"));

const googleProvider = () => {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  return provider;
};

const AuthContext = createContext();

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(() => auth?.currentUser ?? null);
  const [loading, setLoading] = useState(() => !auth?.currentUser);
  const [authHint, setAuthHint] = useState(() => readAuthHint());
  // Firebase keeps the same user object after reload(), so this is tracked on its own.
  const [isEmailVerified, setIsEmailVerified] = useState(() => Boolean(auth?.currentUser?.emailVerified));

  const signup = useCallback(async (email, password) => {
    const credential = await createUserWithEmailAndPassword(auth, email, password);
    // The account exists either way; a failed email can be resent from the banner.
    sendEmailVerification(credential.user).catch((error) =>
      console.warn("Verification email was not sent:", error)
    );
    return credential;
  }, []);

  const login = useCallback((email, password) => {
    return signInWithEmailAndPassword(auth, email, password);
  }, []);

  const loginWithGoogle = useCallback(() => signInWithPopup(auth, googleProvider()), []);

  const resetPassword = useCallback((email) => sendPasswordResetEmail(auth, email), []);

  const resendVerification = useCallback(() => {
    if (!auth.currentUser) return Promise.resolve();
    return sendEmailVerification(auth.currentUser);
  }, []);

  /** Re-reads the account from Firebase, e.g. after the user clicked the verification link. */
  const refreshUser = useCallback(async () => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    const verified = Boolean(auth.currentUser.emailVerified);
    setIsEmailVerified(verified);
    return verified;
  }, []);

  /** Confirms it is really the owner before a sensitive change. Password accounts need it typed. */
  const reauthenticate = useCallback(async (password) => {
    const user = auth.currentUser;
    if (!user) throw new Error("Not signed in");
    if (hasPasswordSignIn(user)) {
      return reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password));
    }
    return reauthenticateWithPopup(user, googleProvider());
  }, []);

  const changePassword = useCallback(
    async (currentPassword, nextPassword) => {
      await reauthenticate(currentPassword);
      return updatePassword(auth.currentUser, nextPassword);
    },
    [reauthenticate]
  );

  /** Deletes the sign-in itself. Call reauthenticate() first and remove the user's data before this. */
  const deleteAccount = useCallback(async () => {
    if (!auth.currentUser) return;
    writeAuthHint(null);
    setAuthHint(null);
    await deleteUser(auth.currentUser);
  }, []);

  const logout = useCallback(async () => {
    writeAuthHint(null);
    setAuthHint(null);
    return signOut(auth);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setIsEmailVerified(Boolean(user?.emailVerified));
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
      isEmailVerified,
      login,
      loginWithGoogle,
      signup,
      logout,
      resetPassword,
      resendVerification,
      refreshUser,
      reauthenticate,
      changePassword,
      deleteAccount,
    }),
    [
      currentUser,
      loading,
      authHint,
      isEmailVerified,
      login,
      loginWithGoogle,
      signup,
      logout,
      resetPassword,
      resendVerification,
      refreshUser,
      reauthenticate,
      changePassword,
      deleteAccount,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
