import axios from "axios";
import { getSessionId } from "./session";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
});

// Chaque requête porte l'identifiant de session du visiteur
api.interceptors.request.use((config) => {
  config.headers.set("x-session-id", getSessionId());
  return config;
});

export const getErrorMessage = (error: unknown): string => {
  if (axios.isAxiosError(error)) {
    return error.response?.data?.message || "Impossible de joindre l'API";
  }
  return "Une erreur inattendue est survenue";
};

export default api;