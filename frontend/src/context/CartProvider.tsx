import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { CartContext, emptyCart } from "./cartContext";
import type { CartContextValue } from "./cartContext";
import { getErrorMessage } from "../services/api";
import {
  addToCart,
  clearCartRequest,
  fetchCart,
  removeCartItem,
  updateCartItem,
} from "../services/shopApi";
import type { Cart } from "../types";

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<Cart>(emptyCart);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refreshCart = useCallback(async () => {
    try {
      setCart(await fetchCart());
      setError("");
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  // Exécute une action sur le panier et met l'état à jour avec la réponse de l'API
  const run = useCallback(async (action: () => Promise<Cart>): Promise<boolean> => {
    try {
      setCart(await action());
      setError("");
      return true;
    } catch (e) {
      setError(getErrorMessage(e));
      return false;
    }
  }, []);

  const addItem = useCallback(
    (productId: string, quantity = 1) => run(() => addToCart(productId, quantity)),
    [run]
  );

  const updateItem = useCallback(
    (productId: string, quantity: number) => run(() => updateCartItem(productId, quantity)),
    [run]
  );

  const removeItem = useCallback(
    (productId: string) => run(() => removeCartItem(productId)),
    [run]
  );

  const clearCart = useCallback(async () => {
    await run(() => clearCartRequest());
  }, [run]);

  const value = useMemo<CartContextValue>(
    () => ({ cart, loading, error, addItem, updateItem, removeItem, clearCart, refreshCart }),
    [cart, loading, error, addItem, updateItem, removeItem, clearCart, refreshCart]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}