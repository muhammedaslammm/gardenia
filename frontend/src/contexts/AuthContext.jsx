import { createContext, useEffect, useRef, useState } from "react";
import { apiRequest } from "../utils/api";

const AuthContext = createContext();

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [authStatus, setAuthStatus] = useState("loading");
  const [authError, setAuthError] = useState("");
  const [authCheckKey, setAuthCheckKey] = useState(0);

  const requestIdRef = useRef(0);
  const BACKEND_URL = import.meta.env.VITE_BACKEND_URL;

  useEffect(() => {
    const requestId = ++requestIdRef.current;
    let active = true;

    const fetchAdminDetails = async () => {
      setAuthStatus("loading");
      setAuthError("");

      try {
        const data = await apiRequest("/api/users/me");

        if (!active || requestId !== requestIdRef.current) return;

        if (!data.user) {
          throw new Error("Invalid user response.");
        }

        setUser(data.user);
        setAuthStatus("authenticated");
      } catch (error) {
        if (!active || requestId !== requestIdRef.current) return;

        if (error.status === 401 || error.status === 403) {
          setUser(false);
          setAuthStatus("unauthenticated");
          return;
        }

        console.error("Authentication check failed:", error);

        setAuthError(
          "Unable to verify your session. Please check your connection and try again.",
        );
        setAuthStatus("error");
      }
    };

    fetchAdminDetails();

    return () => {
      active = false;
    };
  }, [BACKEND_URL, authCheckKey]);

  useEffect(() => {
    const invalidate = () => {
      ++requestIdRef.current;
      setUser(false);
      setAuthStatus("unauthenticated");
      setAuthError("");
    };
    window.addEventListener("gardenia:session-invalid", invalidate);
    return () => window.removeEventListener("gardenia:session-invalid", invalidate);
  }, []);

  const retryAuthCheck = () => {
    setAuthCheckKey((prev) => prev + 1);
  };

  const userLogin = async (userData) => {
    ++requestIdRef.current;

    try {
      const data = await apiRequest("/api/users/login", {
        method: "POST",
        body: userData,
      });

      if (!data.user) {
        return {
          success: false,
          message: "Invalid response from server.",
        };
      }

      setUser(data.user);
      setAuthStatus("authenticated");
      setAuthError("");

      return { success: true };
    } catch (error) {
      console.error("Login failed:", error);

      if (error.status === 401 || error.status === 403) {
        setUser(false);
        setAuthStatus("unauthenticated");
      }

      return {
        success: false,
        message: error.message || "Unable to log in. Please try again.",
      };
    }
  };

  const userLogout = async () => {
    ++requestIdRef.current;

    try {
      await apiRequest("/api/users/logout", {
        method: "POST",
      });

      setUser(false);
      setAuthStatus("unauthenticated");
      setAuthError("");

      return true;
    } catch (error) {
      console.error("Logout failed:", error);
      return false;
    }
  };

  const value = {
    user,
    authStatus,
    authError,
    retryAuthCheck,
    userLogin,
    userLogout,
    updateAccountUser: (account) => setUser(previous => previous ? { ...previous, username: account.username, email: account.email } : previous),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export { AuthContext, AuthProvider };
