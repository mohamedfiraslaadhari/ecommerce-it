import { beforeEach, describe, expect, test, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("../services/shopApi", () => ({
  fetchCart: vi.fn(),
  addToCart: vi.fn(),
  updateCartItem: vi.fn(),
  removeCartItem: vi.fn(),
  clearCartRequest: vi.fn(),
}));

import { CartProvider } from "../context/CartProvider";
import { useCart } from "../hooks/useCart";
import { addToCart, fetchCart } from "../services/shopApi";
import { makeCart, makeCartItem } from "../test/factories";

function Consumer() {
  const { cart, loading, error, addItem } = useCart();

  if (loading) {
    return <p>chargement</p>;
  }

  return (
    <div>
      <p data-testid="count">{cart.itemCount}</p>
      <p data-testid="error">{error}</p>
      <button onClick={() => addItem("p1", 1)}>ajouter</button>
    </div>
  );
}

const renderProvider = () =>
  render(
    <CartProvider>
      <Consumer />
    </CartProvider>
  );

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(fetchCart).mockResolvedValue(makeCart());
});

describe("CartProvider", () => {
  test("charge le panier au démarrage", async () => {
    vi.mocked(fetchCart).mockResolvedValue(makeCart([makeCartItem({ quantity: 2 })]));

    renderProvider();

    await waitFor(() => expect(screen.getByTestId("count")).toHaveTextContent("2"));
    expect(fetchCart).toHaveBeenCalledTimes(1);
  });

  test("met le panier à jour après un ajout", async () => {
    vi.mocked(addToCart).mockResolvedValue(makeCart([makeCartItem({ quantity: 3 })]));
    const user = userEvent.setup();

    renderProvider();
    await user.click(await screen.findByRole("button", { name: "ajouter" }));

    await waitFor(() => expect(screen.getByTestId("count")).toHaveTextContent("3"));
    expect(addToCart).toHaveBeenCalledWith("p1", 1);
  });

  test("expose le message d'erreur quand l'ajout échoue", async () => {
    vi.mocked(addToCart).mockRejectedValue(new Error("Panne"));
    const user = userEvent.setup();

    renderProvider();
    await user.click(await screen.findByRole("button", { name: "ajouter" }));

    await waitFor(() =>
      expect(screen.getByTestId("error")).toHaveTextContent("Une erreur inattendue est survenue")
    );
  });
});