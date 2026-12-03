import axios from "axios";
import { getToken } from "./authStorage";
import { getSessionId } from "./session";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
});

// Chaque requête porte l'identifiant de session et, si l'utilisateur est connecté, son jeton JWT
api.interceptors.request.use((config) => {
  config.headers.set("x-session-id", getSessionId());

  const token = getToken();
  if (token) {
    config.headers.set("Authorization", `Bearer ${token}`);
  }

  return config;
});

export const getErrorMessage = (error: unknown): string => {
  if (axios.isAxiosError(error)) {
    return error.response?.data?.message || "Impossible de joindre l'API";
  }
  return "Une erreur inattendue est survenue";
};

export const isUnauthorized = (error: unknown): boolean =>
  axios.isAxiosError(error) && error.response?.status === 401;

export default api;