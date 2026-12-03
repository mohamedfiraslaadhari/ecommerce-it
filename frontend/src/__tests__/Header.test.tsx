import { beforeEach, describe, expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

vi.mock("../hooks/useCart", () => ({ useCart: vi.fn() }));
vi.mock("../hooks/useAuth", () => ({ useAuth: vi.fn() }));

import Header from "../components/Header";
import { useAuth } from "../hooks/useAuth";
import { useCart } from "../hooks/useCart";
import {
  makeAuthValue,
  makeCart,
  makeCartItem,
  makeCartValue,
  makeUser,
} from "../test/factories";

const renderHeader = () =>
  render(
    <MemoryRouter>
      <Header />
    </MemoryRouter>
  );

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(useCart).mockReturnValue(makeCartValue());
  vi.mocked(useAuth).mockReturnValue(makeAuthValue());
});

describe("Header", () => {
  test("affiche la navigation et le nombre d'articles du panier", () => {
    vi.mocked(useCart).mockReturnValue(
      makeCartValue({ cart: makeCart([makeCartItem({ quantity: 3 })]) })
    );

    renderHeader();

    expect(screen.getByRole("link", { name: /Catalogue/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Mes commandes/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Panier/ })).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
  });

  test("propose la connexion et l'inscription aux visiteurs", () => {
    renderHeader();

    expect(screen.getByRole("link", { name: "Connexion" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Inscription" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Déconnexion" })).not.toBeInTheDocument();
  });

  test("affiche le nom de l'utilisateur connecté et permet de se déconnecter", async () => {
    const auth = makeAuthValue({ user: makeUser({ name: "Firas" }) });
    vi.mocked(useAuth).mockReturnValue(auth);
    const user = userEvent.setup();

    renderHeader();

    expect(screen.getByText("Firas")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Connexion" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Déconnexion" }));

    expect(auth.logout).toHaveBeenCalled();
  });
});