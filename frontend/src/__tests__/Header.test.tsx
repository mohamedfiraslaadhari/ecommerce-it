import { describe, expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

vi.mock("../hooks/useCart", () => ({ useCart: vi.fn() }));

import Header from "../components/Header";
import { useCart } from "../hooks/useCart";
import { makeCart, makeCartItem, makeCartValue } from "../test/factories";

describe("Header", () => {
  test("affiche la navigation et le nombre d'articles du panier", () => {
    vi.mocked(useCart).mockReturnValue(
      makeCartValue({ cart: makeCart([makeCartItem({ quantity: 3 })]) })
    );

    render(
      <MemoryRouter>
        <Header />
      </MemoryRouter>
    );

    expect(screen.getByRole("link", { name: /Catalogue/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Panier/ })).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
  });
});