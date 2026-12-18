
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  api,
  clearSession,
  saveSession,
} from "../services/api.js";

const AuthContext = createContext(null);

function getStoredUser() {
  try {
    return JSON.parse(
      localStorage.getItem("recipehub_user") || "null"
    );
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getStoredUser);

  // Verify logged-in user with backend
  useEffect(() => {
    let active = true;

    const verifyUser = async () => {
      const token = localStorage.getItem("recipehub_access");

      if (!token) {
        return;
      }

      try {
        const profile = await api.currentUser();

        if (active) {
          const refresh = localStorage.getItem("recipehub_refresh");

          saveSession({
            access: localStorage.getItem("recipehub_access"),
            refresh,
            user: profile,
          });

          setUser(profile);
        }
      } catch (error) {
        if (active) {
          clearSession();
          setUser(null);
        }
      }
    };

    verifyUser();

    return () => {
      active = false;
    };
  }, []);

  // Login and get verified user details
  const login = async (credentials) => {
    const result = await api.login(credentials);

    const temporaryUser = {
      username: credentials.username,
    };

    saveSession({
      ...result,
      user: temporaryUser,
    });

    try {
      const profile = await api.currentUser();

      saveSession({
        ...result,
        user: profile,
      });

      setUser(profile);
    } catch (error) {
      clearSession();
      setUser(null);
      throw error;
    }
  };

  // Register new user
  const register = async (details) => {
    const result = await api.register(details);

    saveSession({
      ...result,
      user: result.user,
    });

    try {
      const profile = await api.currentUser();

      saveSession({
        ...result,
        user: profile,
      });

      setUser(profile);
    } catch (error) {
      clearSession();
      setUser(null);
      throw error;
    }
  };

  // Logout
  const logout = async () => {
    const refresh = localStorage.getItem("recipehub_refresh");

    try {
      if (refresh) {
        await api.logout(refresh);
      }
    } finally {
      clearSession();
      setUser(null);
    }
  };

  const value = useMemo(
    () => ({
      user,
      login,
      register,
      logout,
    }),
    [user]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
