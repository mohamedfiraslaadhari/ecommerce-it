import { describe, expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

vi.mock("../hooks/useCart", () => ({ useCart: vi.fn() }));

import CartPage from "../pages/CartPage";
import { useCart } from "../hooks/useCart";
import { makeCart, makeCartItem, makeCartValue, makeProduct } from "../test/factories";

const renderPage = () =>
  render(
    <MemoryRouter>
      <CartPage />
    </MemoryRouter>
  );

describe("CartPage", () => {
  test("affiche un message de chargement", () => {
    vi.mocked(useCart).mockReturnValue(makeCartValue({ loading: true }));

    renderPage();

    expect(screen.getByText("Chargement du panier...")).toBeInTheDocument();
  });

  test("affiche un message quand le panier est vide", () => {
    vi.mocked(useCart).mockReturnValue(makeCartValue());

    renderPage();

    expect(screen.getByText("Votre panier est vide.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Voir le catalogue" })).toBeInTheDocument();
  });

  test("affiche les articles et le total", () => {
    const cart = makeCart([makeCartItem({ quantity: 2 })]);
    vi.mocked(useCart).mockReturnValue(makeCartValue({ cart }));

    renderPage();

    expect(screen.getByText("Routeur Wi-Fi 6")).toBeInTheDocument();
    expect(screen.getAllByText(/200,00/).length).toBeGreaterThan(0);
    expect(screen.getByRole("link", { name: "Passer au paiement" })).toBeInTheDocument();
  });

  test("augmente la quantité au clic sur +", async () => {
    const value = makeCartValue({ cart: makeCart([makeCartItem({ quantity: 2 })]) });
    vi.mocked(useCart).mockReturnValue(value);
    const user = userEvent.setup();

    renderPage();
    await user.click(screen.getByRole("button", { name: "Augmenter la quantité" }));

    expect(value.updateItem).toHaveBeenCalledWith("p1", 3);
  });

  test("diminue la quantité au clic sur -", async () => {
    const value = makeCartValue({ cart: makeCart([makeCartItem({ quantity: 2 })]) });
    vi.mocked(useCart).mockReturnValue(value);
    const user = userEvent.setup();

    renderPage();
    await user.click(screen.getByRole("button", { name: "Diminuer la quantité" }));

    expect(value.updateItem).toHaveBeenCalledWith("p1", 1);
  });

  test("désactive le bouton - quand la quantité est 1", () => {
    vi.mocked(useCart).mockReturnValue(
      makeCartValue({ cart: makeCart([makeCartItem({ quantity: 1 })]) })
    );

    renderPage();

    expect(screen.getByRole("button", { name: "Diminuer la quantité" })).toBeDisabled();
  });

  test("désactive le bouton + quand le stock est atteint", () => {
    const item = makeCartItem({ product: makeProduct({ stock: 2 }), quantity: 2 });
    vi.mocked(useCart).mockReturnValue(makeCartValue({ cart: makeCart([item]) }));

    renderPage();

    expect(screen.getByRole("button", { name: "Augmenter la quantité" })).toBeDisabled();
  });

  test("supprime un article", async () => {
    const value = makeCartValue({ cart: makeCart([makeCartItem()]) });
    vi.mocked(useCart).mockReturnValue(value);
    const user = userEvent.setup();

    renderPage();
    await user.click(screen.getByRole("button", { name: "Supprimer" }));

    expect(value.removeItem).toHaveBeenCalledWith("p1");
  });

  test("vide le panier", async () => {
    const value = makeCartValue({ cart: makeCart([makeCartItem()]) });
    vi.mocked(useCart).mockReturnValue(value);
    const user = userEvent.setup();

    renderPage();
    await user.click(screen.getByRole("button", { name: "Vider le panier" }));

    expect(value.clearCart).toHaveBeenCalled();
  });

  test("affiche le message d'erreur de l'API", () => {
    vi.mocked(useCart).mockReturnValue(makeCartValue({ error: "Stock insuffisant" }));

    renderPage();

    expect(screen.getByText("Stock insuffisant")).toBeInTheDocument();
  });
});