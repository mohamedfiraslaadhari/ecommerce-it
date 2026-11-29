import { beforeEach, describe, expect, test, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

vi.mock("../hooks/useCart", () => ({ useCart: vi.fn() }));
vi.mock("../services/shopApi", () => ({ fetchOrder: vi.fn() }));

import ConfirmationPage from "../pages/ConfirmationPage";
import { useCart } from "../hooks/useCart";
import { fetchOrder } from "../services/shopApi";
import { makeCartValue } from "../test/factories";
import type { Order } from "../types";

const makeOrder = (status: Order["status"]): Order => ({
  _id: "o1",
  customerEmail: "client@test.com",
  items: [{ product: "p1", name: "Routeur Wi-Fi 6", price: 100, quantity: 2 }],
  totalAmount: 200,
  status,
});

const renderPage = (search = "") =>
  render(
    <MemoryRouter initialEntries={[`/confirmation/o1${search}`]}>
      <Routes>
        <Route path="/confirmation/:orderId" element={<ConfirmationPage />} />
      </Routes>
    </MemoryRouter>
  );

let cartValue = makeCartValue();

beforeEach(() => {
  vi.clearAllMocks();
  cartValue = makeCartValue();
  vi.mocked(useCart).mockReturnValue(cartValue);
});

describe("ConfirmationPage", () => {
  test("confirme la commande payée et vide le panier", async () => {
    vi.mocked(fetchOrder).mockResolvedValue(makeOrder("paid"));

    renderPage();

    expect(await screen.findByText("Merci pour votre commande !")).toBeInTheDocument();
    expect(screen.getByText("Routeur Wi-Fi 6")).toBeInTheDocument();
    expect(screen.getByText("Email : client@test.com")).toBeInTheDocument();
    await waitFor(() => expect(cartValue.clearCart).toHaveBeenCalled());
  });

  test("indique un paiement non abouti quand la commande a échoué", async () => {
    vi.mocked(fetchOrder).mockResolvedValue(makeOrder("failed"));

    renderPage();

    expect(await screen.findByText("Paiement non abouti")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Retour au paiement" })).toBeInTheDocument();
    expect(cartValue.clearCart).not.toHaveBeenCalled();
  });

  test("indique que le paiement est en cours de validation", async () => {
    vi.mocked(fetchOrder).mockResolvedValue(makeOrder("pending"));

    renderPage();

    expect(
      await screen.findByText("Votre paiement est en cours de validation...")
    ).toBeInTheDocument();
    expect(cartValue.clearCart).not.toHaveBeenCalled();
  });

  test("indique un refus quand Stripe signale un échec", async () => {
    vi.mocked(fetchOrder).mockResolvedValue(makeOrder("pending"));

    renderPage("?redirect_status=failed");

    expect(
      await screen.findByText("Le paiement a été refusé. Vous pouvez réessayer.")
    ).toBeInTheDocument();
  });

  test("affiche une erreur quand la commande est introuvable", async () => {
    vi.mocked(fetchOrder).mockRejectedValue(new Error("Introuvable"));

    renderPage();

    expect(await screen.findByText("Une erreur inattendue est survenue")).toBeInTheDocument();
  });
});