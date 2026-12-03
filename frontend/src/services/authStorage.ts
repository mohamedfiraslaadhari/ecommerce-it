import type { User } from "../types";

const TOKEN_KEY = "ecommerce-token";
const USER_KEY = "ecommerce-user";

// Le jeton et l'utilisateur sont gardés dans le navigateur (localStorage)
export const getToken = (): string | null => {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};

export const getStoredUser = (): User | null => {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
};

export const saveSession = (token: string, user: User): void => {
  try {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    // stockage indisponible : la session ne sera pas conservée
  }
};

export const clearSession = (): void => {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  } catch {
    // stockage indisponible
  }
};