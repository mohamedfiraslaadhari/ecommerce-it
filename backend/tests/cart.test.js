const request = require("supertest");

jest.mock("../src/models/Cart", () => ({ findOne: jest.fn() }));
jest.mock("../src/models/Product", () => ({ findById: jest.fn() }));

const app = require("../src/app");
const Cart = require("../src/models/Cart");
const Product = require("../src/models/Product");

const PRODUCT_ID = "507f1f77bcf86cd799439011";
const SESSION = "session-test";

const routeur = { _id: PRODUCT_ID, name: "Routeur Wi-Fi 6", price: 89, stock: 22 };

// Faux panier : findOne(...) renvoie cet objet, et .populate(...) renvoie le panier "peuplé"
const fakeCart = (items, populated) => ({
  items,
  save: jest.fn().mockResolvedValue(),
  populate: jest.fn().mockResolvedValue(populated),
});

beforeEach(() => {
  jest.resetAllMocks();
});

describe("GET /api/cart", () => {
  test("répond 400 sans en-tête x-session-id", async () => {
    const res = await request(app).get("/api/cart");

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("En-tête x-session-id manquant");
  });

  test("renvoie un panier vide si aucun panier n'existe", async () => {
    Cart.findOne.mockReturnValue({ populate: jest.fn().mockResolvedValue(null) });

    const res = await request(app).get("/api/cart").set("x-session-id", SESSION);

    expect(res.status).toBe(200);
    expect(res.body.items).toEqual([]);
    expect(res.body.total).toBe(0);
  });

  test("calcule le sous-total et le total côté serveur", async () => {
    Cart.findOne.mockReturnValue({
      populate: jest.fn().mockResolvedValue({
        items: [{ product: routeur, quantity: 2 }],
      }),
    });

    const res = await request(app).get("/api/cart").set("x-session-id", SESSION);

    expect(res.status).toBe(200);
    expect(res.body.itemCount).toBe(2);
    expect(res.body.items[0].subtotal).toBe(178);
    expect(res.body.total).toBe(178);
  });
});

describe("POST /api/cart/items", () => {
  test("répond 400 si l'identifiant du produit est invalide", async () => {
    const res = await request(app)
      .post("/api/cart/items")
      .set("x-session-id", SESSION)
      .send({ productId: "abc", quantity: 1 });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Identifiant de produit invalide");
  });

  test("répond 400 si la quantité est invalide", async () => {
    const res = await request(app)
      .post("/api/cart/items")
      .set("x-session-id", SESSION)
      .send({ productId: PRODUCT_ID, quantity: 0 });

    expect(res.status).toBe(400);
  });

  test("répond 404 si le produit n'existe pas", async () => {
    Product.findById.mockResolvedValue(null);

    const res = await request(app)
      .post("/api/cart/items")
      .set("x-session-id", SESSION)
      .send({ productId: PRODUCT_ID, quantity: 1 });

    expect(res.status).toBe(404);
    expect(res.body.message).toBe("Produit introuvable");
  });

  test("répond 400 si le stock est insuffisant", async () => {
    Product.findById.mockResolvedValue({ ...routeur, stock: 1 });
    Cart.findOne.mockReturnValue(fakeCart([], null));

    const res = await request(app)
      .post("/api/cart/items")
      .set("x-session-id", SESSION)
      .send({ productId: PRODUCT_ID, quantity: 2 });

    expect(res.status).toBe(400);
    expect(res.body.message).toContain("Stock insuffisant");
  });

  test("ajoute un article et répond 201 avec le total", async () => {
    Product.findById.mockResolvedValue(routeur);
    const populated = { items: [{ product: routeur, quantity: 2 }] };
    const cart = fakeCart([], populated);
    Cart.findOne.mockReturnValue(cart);

    const res = await request(app)
      .post("/api/cart/items")
      .set("x-session-id", SESSION)
      .send({ productId: PRODUCT_ID, quantity: 2 });

    expect(res.status).toBe(201);
    expect(res.body.itemCount).toBe(2);
    expect(res.body.total).toBe(178);
    expect(cart.save).toHaveBeenCalled();
  });
});

describe("PUT /api/cart/items/:productId", () => {
  test("répond 400 si la quantité dépasse le stock", async () => {
    Cart.findOne.mockResolvedValue(fakeCart([{ product: PRODUCT_ID, quantity: 1 }], null));
    Product.findById.mockResolvedValue({ ...routeur, stock: 5 });

    const res = await request(app)
      .put(`/api/cart/items/${PRODUCT_ID}`)
      .set("x-session-id", SESSION)
      .send({ quantity: 50 });

    expect(res.status).toBe(400);
    expect(res.body.message).toContain("Stock insuffisant");
  });
});

describe("DELETE /api/cart/items/:productId", () => {
  test("répond 404 si le panier n'existe pas", async () => {
    Cart.findOne.mockResolvedValue(null);

    const res = await request(app)
      .delete(`/api/cart/items/${PRODUCT_ID}`)
      .set("x-session-id", SESSION);

    expect(res.status).toBe(404);
    expect(res.body.message).toBe("Panier introuvable");
  });

  test("répond 404 si l'article n'est pas dans le panier", async () => {
    Cart.findOne.mockResolvedValue(fakeCart([], null));

    const res = await request(app)
      .delete(`/api/cart/items/${PRODUCT_ID}`)
      .set("x-session-id", SESSION);

    expect(res.status).toBe(404);
    expect(res.body.message).toBe("Article absent du panier");
  });
});