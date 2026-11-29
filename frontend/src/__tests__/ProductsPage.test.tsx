import { beforeEach, describe, expect, test, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("../hooks/useCart", () => ({ useCart: vi.fn() }));
vi.mock("../services/shopApi", () => ({ fetchProducts: vi.fn() }));

import ProductsPage from "../pages/ProductsPage";
import { useCart } from "../hooks/useCart";
import { fetchProducts } from "../services/shopApi";
import { makeCartValue, makeProduct } from "../test/factories";

const products = [
  makeProduct({ _id: "p1", name: "Routeur Wi-Fi 6" }),
  makeProduct({ _id: "p2", name: "Souris sans fil", category: "Périphériques" }),
];

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(useCart).mockReturnValue(makeCartValue());
  vi.mocked(fetchProducts).mockResolvedValue([]);
});

describe("ProductsPage", () => {
  test("affiche les produits reçus de l'API", async () => {
    vi.mocked(fetchProducts).mockResolvedValue(products);

    render(<ProductsPage />);

    expect(await screen.findByText("Routeur Wi-Fi 6")).toBeInTheDocument();
    expect(screen.getByText("Souris sans fil")).toBeInTheDocument();
  });

  test("affiche un message quand aucun produit ne correspond", async () => {
    render(<ProductsPage />);

    expect(
      await screen.findByText("Aucun produit ne correspond à votre recherche.")
    ).toBeInTheDocument();
  });

  test("affiche une erreur quand l'API échoue", async () => {
    vi.mocked(fetchProducts).mockRejectedValue(new Error("Panne"));

    render(<ProductsPage />);

    expect(await screen.findByText("Une erreur inattendue est survenue")).toBeInTheDocument();
  });

  test("ajoute un produit au panier et confirme", async () => {
    const value = makeCartValue();
    vi.mocked(useCart).mockReturnValue(value);
    vi.mocked(fetchProducts).mockResolvedValue([products[0]]);
    const user = userEvent.setup();

    render(<ProductsPage />);
    await user.click(await screen.findByRole("button", { name: "Ajouter au panier" }));

    expect(value.addItem).toHaveBeenCalledWith("p1", 1);
    expect(await screen.findByText("Produit ajouté au panier")).toBeInTheDocument();
  });

  test("filtre les produits par catégorie", async () => {
    const user = userEvent.setup();

    render(<ProductsPage />);
    await user.selectOptions(screen.getByRole("combobox"), "Réseau");

    await waitFor(() =>
      expect(fetchProducts).toHaveBeenLastCalledWith({ category: "Réseau", search: "" })
    );
  });

  test("recherche un produit par son nom", async () => {
    const user = userEvent.setup();

    render(<ProductsPage />);
    await user.type(screen.getByRole("searchbox"), "souris");

    await waitFor(() =>
      expect(fetchProducts).toHaveBeenLastCalledWith({ category: "", search: "souris" })
    );
  });
});