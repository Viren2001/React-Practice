import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

export default function ProtectedRoute({ children, fallback = null }) {
  const { currentUser, loading, authHint } = useAuth();

  if (loading === true) {
    return authHint ? children : fallback;
  }

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  return children;
}
