import { vi } from "vitest";
import type { AuthContextValue } from "../context/authContext";
import type { CartContextValue } from "../context/cartContext";
import type { Cart, CartItem, Product, User } from "../types";

// Fabriques de fausses données pour les tests

export const makeProduct = (overrides: Partial<Product> = {}): Product => ({
  _id: "p1",
  name: "Routeur Wi-Fi 6",
  description: "Routeur double bande",
  price: 100,
  category: "Réseau",
  stock: 22,
  image: "",
  ...overrides,
});

export const makeCartItem = (overrides: Partial<CartItem> = {}): CartItem => {
  const product = overrides.product ?? makeProduct();
  const quantity = overrides.quantity ?? 1;

  return {
    product,
    quantity,
    subtotal: product.price * quantity,
  };
};

export const makeCart = (items: CartItem[] = []): Cart => ({
  sessionId: "test",
  items,
  itemCount: items.reduce((total, item) => total + item.quantity, 0),
  total: items.reduce((total, item) => total + item.subtotal, 0),
});

// Fausse valeur du contexte du panier, avec des fonctions espionnes
export const makeCartValue = (overrides: Partial<CartContextValue> = {}): CartContextValue => ({
  cart: makeCart(),
  loading: false,
  error: "",
  addItem: vi.fn().mockResolvedValue(true),
  updateItem: vi.fn().mockResolvedValue(true),
  removeItem: vi.fn().mockResolvedValue(true),
  clearCart: vi.fn().mockResolvedValue(undefined),
  refreshCart: vi.fn().mockResolvedValue(undefined),
  ...overrides,
});

export const makeUser = (overrides: Partial<User> = {}): User => ({
  id: "u1",
  name: "Firas",
  email: "firas@test.com",
  role: "customer",
  ...overrides,
});

// Fausse valeur du contexte d'authentification (visiteur non connecté par défaut)
export const makeAuthValue = (overrides: Partial<AuthContextValue> = {}): AuthContextValue => ({
  user: null,
  login: vi.fn().mockResolvedValue(undefined),
  register: vi.fn().mockResolvedValue(undefined),
  logout: vi.fn(),
  ...overrides,
});