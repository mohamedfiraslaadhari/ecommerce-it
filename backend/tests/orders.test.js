const request = require("supertest");

jest.mock("../src/models/Cart", () => ({ findOne: jest.fn() }));
jest.mock("../src/models/Order", () => ({
  create: jest.fn(),
  find: jest.fn(),
  findById: jest.fn(),
  findOne: jest.fn(),
}));
jest.mock("../src/config/stripe", () => ({
  paymentIntents: { create: jest.fn() },
  webhooks: { constructEvent: jest.fn() },
}));

const app = require("../src/app");
const Cart = require("../src/models/Cart");
const Order = require("../src/models/Order");
const stripe = require("../src/config/stripe");

const SESSION = "session-test";
const ORDER_ID = "507f1f77bcf86cd799439021";

const routeur = { _id: "p1", name: "Routeur Wi-Fi 6", price: 89, stock: 22 };

// Simule Cart.findOne(...).populate(...)
const mockCart = (populated) => {
  Cart.findOne.mockReturnValue({ populate: jest.fn().mockResolvedValue(populated) });
};

// Simule Order.find(...).sort(...).limit(...)
const mockFind = (result) => {
  Order.find.mockReturnValue({
    sort: jest.fn().mockReturnValue({ limit: jest.fn().mockResolvedValue(result) }),
  });
};

beforeEach(() => {
  jest.resetAllMocks();
});

describe("POST /api/orders/checkout", () => {
  test("répond 400 sans en-tête x-session-id", async () => {
    const res = await request(app).post("/api/orders/checkout").send({});

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("En-tête x-session-id manquant");
  });

  test("répond 400 si l'email est invalide", async () => {
    const res = await request(app)
      .post("/api/orders/checkout")
      .set("x-session-id", SESSION)
      .send({ customerEmail: "pas-un-email" });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Adresse email invalide");
  });

  test("répond 400 si le panier est vide", async () => {
    mockCart({ items: [] });

    const res = await request(app)
      .post("/api/orders/checkout")
      .set("x-session-id", SESSION)
      .send({});

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Le panier est vide");
  });

  test("répond 400 si le stock est insuffisant", async () => {
    mockCart({ items: [{ product: { ...routeur, stock: 1 }, quantity: 3 }] });

    const res = await request(app)
      .post("/api/orders/checkout")
      .set("x-session-id", SESSION)
      .send({});

    expect(res.status).toBe(400);
    expect(res.body.message).toContain("Stock insuffisant");
    expect(Order.create).not.toHaveBeenCalled();
  });

  test("crée la commande en attente et l'intention de paiement", async () => {
    mockCart({ items: [{ product: routeur, quantity: 2 }] });
    const order = { _id: "order123", status: "pending", save: jest.fn().mockResolvedValue() };
    Order.create.mockResolvedValue(order);
    stripe.paymentIntents.create.mockResolvedValue({
      id: "pi_test",
      client_secret: "pi_test_secret",
    });

    const res = await request(app)
      .post("/api/orders/checkout")
      .set("x-session-id", SESSION)
      .send({ customerEmail: "client@test.com" });

    expect(res.status).toBe(201);
    expect(res.body.orderId).toBe("order123");
    expect(res.body.clientSecret).toBe("pi_test_secret");
    expect(res.body.totalAmount).toBe(178);

    // Le montant est envoyé à Stripe en centimes
    expect(stripe.paymentIntents.create).toHaveBeenCalledWith(
      expect.objectContaining({
        amount: 17800,
        currency: "eur",
        metadata: { orderId: "order123" },
      })
    );
    // La commande est liée au visiteur grâce à son identifiant de session
    expect(Order.create).toHaveBeenCalledWith(
      expect.objectContaining({ sessionId: SESSION, status: "pending", totalAmount: 178 })
    );
    expect(order.stripePaymentIntentId).toBe("pi_test");
  });

  test("répond 502 et marque la commande en échec si Stripe plante", async () => {
    mockCart({ items: [{ product: routeur, quantity: 1 }] });
    const order = { _id: "order456", status: "pending", save: jest.fn().mockResolvedValue() };
    Order.create.mockResolvedValue(order);
    stripe.paymentIntents.create.mockRejectedValue(new Error("Stripe indisponible"));

    const res = await request(app)
      .post("/api/orders/checkout")
      .set("x-session-id", SESSION)
      .send({});

    expect(res.status).toBe(502);
    expect(order.status).toBe("failed");
  });
});

describe("GET /api/orders", () => {
  test("répond 400 sans en-tête x-session-id", async () => {
    const res = await request(app).get("/api/orders");

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("En-tête x-session-id manquant");
  });

  test("renvoie les commandes du visiteur", async () => {
    mockFind([
      { _id: "o2", status: "paid", totalAmount: 178 },
      { _id: "o1", status: "paid", totalAmount: 89 },
    ]);

    const res = await request(app).get("/api/orders").set("x-session-id", SESSION);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(Order.find).toHaveBeenCalledWith(expect.objectContaining({ sessionId: SESSION }));
  });

  test("répond 500 si la base échoue", async () => {
    Order.find.mockReturnValue({
      sort: jest.fn().mockReturnValue({
        limit: jest.fn().mockRejectedValue(new Error("Base indisponible")),
      }),
    });

    const res = await request(app).get("/api/orders").set("x-session-id", SESSION);

    expect(res.status).toBe(500);
    expect(res.body.message).toBe("Erreur serveur");
  });
});

describe("GET /api/orders/:id", () => {
  test("répond 400 si l'identifiant est invalide", async () => {
    const res = await request(app).get("/api/orders/abc");

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Identifiant de commande invalide");
  });

  test("répond 404 si la commande n'existe pas", async () => {
    Order.findById.mockResolvedValue(null);

    const res = await request(app).get(`/api/orders/${ORDER_ID}`);

    expect(res.status).toBe(404);
    expect(res.body.message).toBe("Commande introuvable");
  });

  test("renvoie la commande trouvée", async () => {
    Order.findById.mockResolvedValue({ _id: ORDER_ID, status: "paid", totalAmount: 89 });

    const res = await request(app).get(`/api/orders/${ORDER_ID}`);

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("paid");
  });
});