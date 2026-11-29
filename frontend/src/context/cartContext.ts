import { createContext } from "react";
import type { Cart } from "../types";

export interface CartContextValue {
  cart: Cart;
  loading: boolean;
  error: string;
  addItem: (productId: string, quantity?: number) => Promise<boolean>;
  updateItem: (productId: string, quantity: number) => Promise<boolean>;
  removeItem: (productId: string) => Promise<boolean>;
  clearCart: () => Promise<void>;
  refreshCart: () => Promise<void>;
}

export const emptyCart: Cart = { sessionId: "", items: [], itemCount: 0, total: 0 };

export const CartContext = createContext<CartContextValue | null>(null);