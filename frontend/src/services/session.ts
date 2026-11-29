const STORAGE_KEY = "ecommerce-session-id";

let memoryId: string | null = null;

const generateId = (): string => {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `session-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
};

// Identifiant du visiteur, gardé dans le navigateur et envoyé à l'API dans x-session-id
export const getSessionId = (): string => {
  try {
    const existing = localStorage.getItem(STORAGE_KEY);
    if (existing) return existing;

    const created = generateId();
    localStorage.setItem(STORAGE_KEY, created);
    return created;
  } catch {
    if (!memoryId) memoryId = generateId();
    return memoryId;
  }
};