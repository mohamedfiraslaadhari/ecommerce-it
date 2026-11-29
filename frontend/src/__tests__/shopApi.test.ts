import { beforeEach, describe, expect, test, vi } from "vitest";

vi.mock("../services/api", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

import api from "../services/api";
import {
  addToCart,
  createCheckout,
  fetchProducts,
  removeCartItem,
  updateCartItem,
} from "../services/shopApi";

const mockedApi = vi.mocked(api);

beforeEach(() => {
  vi.clearAllMocks();
});

describe("fetchProducts", () => {
  test("n'envoie aucun paramètre sans filtre", async () => {
    mockedApi.get.mockResolvedValue({ data: [] });

    await fetchProducts();

    expect(mockedApi.get).toHaveBeenCalledWith("/products", { params: {} });
  });

  test("envoie la catégorie et la recherche quand elles sont renseignées", async () => {
    mockedApi.get.mockResolvedValue({ data: [] });

    await fetchProducts({ category: "Réseau", search: "wifi" });

    expect(mockedApi.get).toHaveBeenCalledWith("/products", {
      params: { category: "Réseau", search: "wifi" },
    });
  });
});

describe("panier", () => {
  test("addToCart envoie le produit et la quantité", async () => {
    mockedApi.post.mockResolvedValue({ data: { itemCount: 2 } });

    const cart = await addToCart("p1", 2);

    expect(mockedApi.post).toHaveBeenCalledWith("/cart/items", {
      productId: "p1",
      quantity: 2,
    });
    expect(cart.itemCount).toBe(2);
  });

  test("updateCartItem envoie la nouvelle quantité", async () => {
    mockedApi.put.mockResolvedValue({ data: { itemCount: 4 } });

    await updateCartItem("p1", 4);

    expect(mockedApi.put).toHaveBeenCalledWith("/cart/items/p1", { quantity: 4 });
  });

  test("removeCartItem supprime l'article", async () => {
    mockedApi.delete.mockResolvedValue({ data: { itemCount: 0 } });

    await removeCartItem("p1");

    expect(mockedApi.delete).toHaveBeenCalledWith("/cart/items/p1");
  });
});

describe("createCheckout", () => {
  test("envoie l'email et renvoie les données de paiement", async () => {
    mockedApi.post.mockResolvedValue({
      data: { orderId: "o1", clientSecret: "secret", totalAmount: 89, currency: "eur" },
    });

    const checkout = await createCheckout("client@test.com");

    expect(mockedApi.post).toHaveBeenCalledWith("/orders/checkout", {
      customerEmail: "client@test.com",
    });
    expect(checkout.orderId).toBe("o1");
  });
});