import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { AuthContext } from "./authContext";
import type { AuthContextValue } from "./authContext";
import { isUnauthorized } from "../services/api";
import { clearSession, getStoredUser, getToken, saveSession } from "../services/authStorage";
import { fetchMe, loginUser, registerUser } from "../services/shopApi";
import type { User } from "../types";

export function AuthProvider({ children }: { children: ReactNode }) {
  // L'utilisateur est restauré tout de suite depuis le navigateur
  const [user, setUser] = useState<User | null>(() => (getToken() ? getStoredUser() : null));

  // Au démarrage, on vérifie auprès du serveur que le jeton est toujours valide
  useEffect(() => {
    if (!getToken()) return;
    let cancelled = false;

    fetchMe()
      .then((me) => {
        if (!cancelled) setUser(me);
      })
      .catch((e) => {
        if (!cancelled && isUnauthorized(e)) {
          clearSession();
          setUser(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const { token, user: loggedUser } = await loginUser(email, password);
    saveSession(token, loggedUser);
    setUser(loggedUser);
  }, []);

  const register = useCallback(async (name: string, email: string, password: string) => {
    const { token, user: newUser } = await registerUser(name, email, password);
    saveSession(token, newUser);
    setUser(newUser);
  }, []);

  const logout = useCallback(() => {
    clearSession();
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, login, register, logout }),
    [user, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}