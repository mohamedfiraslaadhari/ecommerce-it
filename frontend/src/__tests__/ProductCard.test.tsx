import { describe, expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ProductCard from "../components/ProductCard";
import { makeProduct } from "../test/factories";

describe("ProductCard", () => {
  test("affiche le nom, la catégorie, le prix et le stock", () => {
    render(<ProductCard product={makeProduct({ price: 89.9, stock: 22 })} onAdd={vi.fn()} />);

    expect(screen.getByText("Routeur Wi-Fi 6")).toBeInTheDocument();
    expect(screen.getByText("Réseau")).toBeInTheDocument();
    expect(screen.getByText(/89,90/)).toBeInTheDocument();
    expect(screen.getByText("22 en stock")).toBeInTheDocument();
  });

  test("appelle onAdd avec l'identifiant du produit au clic", async () => {
    const onAdd = vi.fn();
    const user = userEvent.setup();
    render(<ProductCard product={makeProduct({ _id: "abc" })} onAdd={onAdd} />);

    await user.click(screen.getByRole("button", { name: "Ajouter au panier" }));

    expect(onAdd).toHaveBeenCalledWith("abc");
  });

  test("désactive le bouton en rupture de stock", () => {
    render(<ProductCard product={makeProduct({ stock: 0 })} onAdd={vi.fn()} />);

    expect(screen.getByText("Rupture de stock")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ajouter au panier" })).toBeDisabled();
  });

  test("désactive le bouton quand la carte est désactivée", () => {
    render(<ProductCard product={makeProduct()} onAdd={vi.fn()} disabled />);

    expect(screen.getByRole("button", { name: "Ajouter au panier" })).toBeDisabled();
  });
});