const request = require("supertest");

jest.mock("../src/models/Product", () => ({
  find: jest.fn(),
  findById: jest.fn(),
}));

const app = require("../src/app");
const Product = require("../src/models/Product");

const PRODUCT_ID = "507f1f77bcf86cd799439011";

const products = [
  { _id: PRODUCT_ID, name: "Routeur Wi-Fi 6", price: 89, category: "Réseau", stock: 22 },
  { _id: "507f1f77bcf86cd799439012", name: "Souris sans fil", price: 39.9, category: "Périphériques", stock: 55 },
];

// Simule Product.find(...).sort(...) qui renvoie la liste
const mockFind = (result) => {
  Product.find.mockReturnValue({ sort: jest.fn().mockResolvedValue(result) });
};

beforeEach(() => {
  jest.resetAllMocks();
});

describe("GET /api/products", () => {
  test("renvoie la liste des produits", async () => {
    mockFind(products);

    const res = await request(app).get("/api/products");

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(Product.find).toHaveBeenCalledWith({});
  });

  test("applique le filtre par catégorie", async () => {
    mockFind([products[0]]);

    const res = await request(app).get("/api/products").query({ category: "Réseau" });

    expect(res.status).toBe(200);
    expect(Product.find).toHaveBeenCalledWith({ category: "Réseau" });
  });

  test("applique la recherche par nom, insensible à la casse", async () => {
    mockFind([products[1]]);

    const res = await request(app).get("/api/products").query({ search: "souris" });

    expect(res.status).toBe(200);
    expect(Product.find).toHaveBeenCalledWith({
      name: { $regex: "souris", $options: "i" },
    });
  });

  test("répond 500 si la base échoue", async () => {
    Product.find.mockReturnValue({
      sort: jest.fn().mockRejectedValue(new Error("Base indisponible")),
    });

    const res = await request(app).get("/api/products");

    expect(res.status).toBe(500);
    expect(res.body.message).toBe("Erreur serveur");
  });
});

describe("GET /api/products/:id", () => {
  test("répond 400 si l'identifiant est invalide", async () => {
    const res = await request(app).get("/api/products/abc");

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Identifiant de produit invalide");
  });

  test("répond 404 si le produit n'existe pas", async () => {
    Product.findById.mockResolvedValue(null);

    const res = await request(app).get(`/api/products/${PRODUCT_ID}`);

    expect(res.status).toBe(404);
    expect(res.body.message).toBe("Produit introuvable");
  });

  test("renvoie le produit trouvé", async () => {
    Product.findById.mockResolvedValue(products[0]);

    const res = await request(app).get(`/api/products/${PRODUCT_ID}`);

    expect(res.status).toBe(200);
    expect(res.body.name).toBe("Routeur Wi-Fi 6");
  });
});