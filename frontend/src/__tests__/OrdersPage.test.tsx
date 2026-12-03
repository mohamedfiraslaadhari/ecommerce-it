import { beforeEach, describe, expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

vi.mock("../hooks/useAuth", () => ({ useAuth: vi.fn() }));
vi.mock("../services/shopApi", () => ({ fetchMyOrders: vi.fn() }));

import OrdersPage from "../pages/OrdersPage";
import { useAuth } from "../hooks/useAuth";
import { fetchMyOrders } from "../services/shopApi";
import { makeAuthValue, makeUser } from "../test/factories";
import type { Order } from "../types";

const makeOrder = (overrides: Partial<Order> = {}): Order => ({
  _id: "507f1f77bcf86cd799439021",
  customerEmail: "client@test.com",
  items: [{ product: "p1", name: "Routeur Wi-Fi 6", price: 100, quantity: 2 }],
  totalAmount: 200,
  status: "paid",
  createdAt: "2026-12-01T10:00:00.000Z",
  ...overrides,
});

const renderPage = () =>
  render(
    <MemoryRouter>
      <OrdersPage />
    </MemoryRouter>
  );

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(useAuth).mockReturnValue(makeAuthValue());
});

describe("OrdersPage", () => {
  test("affiche un message de chargement", () => {
    vi.mocked(fetchMyOrders).mockReturnValue(new Promise(() => {}));

    renderPage();

    expect(screen.getByText("Chargement de vos commandes...")).toBeInTheDocument();
  });

  test("affiche un message quand il n'y a aucune commande", async () => {
    vi.mocked(fetchMyOrders).mockResolvedValue([]);

    renderPage();

    expect(await screen.findByText("Vous n'avez pas encore de commande.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Voir le catalogue" })).toBeInTheDocument();
  });

  test("affiche une commande payée avec ses articles et son total", async () => {
    vi.mocked(fetchMyOrders).mockResolvedValue([makeOrder()]);

    renderPage();

    expect(await screen.findByText("Commande n° 439021")).toBeInTheDocument();
    expect(screen.getByText("Payée")).toBeInTheDocument();
    expect(screen.getByText("Routeur Wi-Fi 6")).toBeInTheDocument();
    expect(screen.getAllByText(/200,00/).length).toBeGreaterThan(0);
  });

  test("affiche le statut d'une commande en attente de paiement", async () => {
    vi.mocked(fetchMyOrders).mockResolvedValue([makeOrder({ status: "pending" })]);

    renderPage();

    expect(await screen.findByText("En attente de paiement")).toBeInTheDocument();
  });

  test("affiche une erreur quand l'API échoue", async () => {
    vi.mocked(fetchMyOrders).mockRejectedValue(new Error("Panne"));

    renderPage();

    expect(await screen.findByText("Une erreur inattendue est survenue")).toBeInTheDocument();
  });

  test("invite un visiteur à se connecter pour retrouver ses commandes", async () => {
    vi.mocked(fetchMyOrders).mockResolvedValue([]);

    renderPage();

    expect(await screen.findByRole("link", { name: "Connectez-vous" })).toBeInTheDocument();
  });

  test("indique le compte dont les commandes sont affichées", async () => {
    vi.mocked(useAuth).mockReturnValue(
      makeAuthValue({ user: makeUser({ email: "firas@test.com" }) })
    );
    vi.mocked(fetchMyOrders).mockResolvedValue([makeOrder()]);

    renderPage();

    expect(await screen.findByText("Commandes du compte firas@test.com")).toBeInTheDocument();
  });
});