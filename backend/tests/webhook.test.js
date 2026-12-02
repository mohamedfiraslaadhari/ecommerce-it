const request = require("supertest");

jest.mock("../src/models/Order", () => ({
  findOne: jest.fn(),
  findById: jest.fn(),
}));
jest.mock("../src/models/Product", () => ({
  updateOne: jest.fn(),
}));
jest.mock("../src/config/stripe", () => ({
  paymentIntents: { create: jest.fn() },
  webhooks: { constructEvent: jest.fn() },
}));

const app = require("../src/app");
const Order = require("../src/models/Order");
const Product = require("../src/models/Product");
const stripe = require("../src/config/stripe");

const makeEvent = (type, object) => ({ type, data: { object } });

// Fausse commande en attente, avec 2 exemplaires du produit p1
const makeOrder = (overrides = {}) => ({
  _id: "o1",
  status: "pending",
  totalAmount: 89,
  items: [{ product: "p1", quantity: 2 }],
  save: jest.fn().mockResolvedValue(),
  ...overrides,
});

// Envoie un corps brut avec une fausse signature (la vérification est simulée)
const sendWebhook = () =>
  request(app)
    .post("/api/webhooks/stripe")
    .set("Content-Type", "application/json")
    .set("stripe-signature", "t=1,v1=fausse")
    .send("{}");

beforeEach(() => {
  jest.resetAllMocks();
  Product.updateOne.mockResolvedValue({});
  jest.spyOn(console, "log").mockImplementation(() => {});
  jest.spyOn(console, "warn").mockImplementation(() => {});
  jest.spyOn(console, "error").mockImplementation(() => {});
});

afterAll(() => {
  jest.restoreAllMocks();
});

describe("POST /api/webhooks/stripe", () => {
  test("répond 400 si la signature est invalide", async () => {
    stripe.webhooks.constructEvent.mockImplementation(() => {
      throw new Error("Signature invalide");
    });

    const res = await sendWebhook();

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Signature du webhook invalide");
  });

  test("passe la commande de pending à paid après un paiement réussi", async () => {
    const order = makeOrder();
    stripe.webhooks.constructEvent.mockReturnValue(
      makeEvent("payment_intent.succeeded", { id: "pi_1", amount_received: 8900, metadata: {} })
    );
    Order.findOne.mockResolvedValue(order);

    const res = await sendWebhook();

    expect(res.status).toBe(200);
    expect(res.body.received).toBe(true);
    expect(order.status).toBe("paid");
    expect(order.save).toHaveBeenCalled();
  });

  test("retire du stock la quantité vendue après un paiement réussi", async () => {
    const order = makeOrder({
      items: [
        { product: "p1", quantity: 2 },
        { product: "p2", quantity: 1 },
      ],
    });
    stripe.webhooks.constructEvent.mockReturnValue(
      makeEvent("payment_intent.succeeded", { id: "pi_1", amount_received: 8900, metadata: {} })
    );
    Order.findOne.mockResolvedValue(order);

    const res = await sendWebhook();

    expect(res.status).toBe(200);
    expect(Product.updateOne).toHaveBeenCalledTimes(2);
    expect(Product.updateOne).toHaveBeenCalledWith({ _id: "p1" }, [
      { $set: { stock: { $max: [0, { $subtract: ["$stock", 2] }] } } },
    ]);
    expect(Product.updateOne).toHaveBeenCalledWith({ _id: "p2" }, [
      { $set: { stock: { $max: [0, { $subtract: ["$stock", 1] }] } } },
    ]);
  });

  test("garde la commande payée même si la mise à jour du stock échoue", async () => {
    const order = makeOrder();
    stripe.webhooks.constructEvent.mockReturnValue(
      makeEvent("payment_intent.succeeded", { id: "pi_1", amount_received: 8900, metadata: {} })
    );
    Order.findOne.mockResolvedValue(order);
    Product.updateOne.mockRejectedValue(new Error("Base indisponible"));

    const res = await sendWebhook();

    expect(res.status).toBe(200);
    expect(order.status).toBe("paid");
  });

  test("ignore un événement déjà traité (idempotence), sans toucher au stock", async () => {
    const order = makeOrder({ status: "paid", save: jest.fn() });
    stripe.webhooks.constructEvent.mockReturnValue(
      makeEvent("payment_intent.succeeded", { id: "pi_1", amount_received: 8900, metadata: {} })
    );
    Order.findOne.mockResolvedValue(order);

    const res = await sendWebhook();

    expect(res.status).toBe(200);
    expect(order.save).not.toHaveBeenCalled();
    expect(Product.updateOne).not.toHaveBeenCalled();
  });

  test("refuse de marquer payée une commande si le montant ne correspond pas", async () => {
    const order = makeOrder({ save: jest.fn() });
    stripe.webhooks.constructEvent.mockReturnValue(
      makeEvent("payment_intent.succeeded", { id: "pi_1", amount_received: 100, metadata: {} })
    );
    Order.findOne.mockResolvedValue(order);

    const res = await sendWebhook();

    expect(res.status).toBe(200);
    expect(order.status).toBe("pending");
    expect(order.save).not.toHaveBeenCalled();
    expect(Product.updateOne).not.toHaveBeenCalled();
  });

  test("passe la commande à failed après un paiement échoué, sans toucher au stock", async () => {
    const order = makeOrder();
    stripe.webhooks.constructEvent.mockReturnValue(
      makeEvent("payment_intent.payment_failed", { id: "pi_1", metadata: {} })
    );
    Order.findOne.mockResolvedValue(order);

    const res = await sendWebhook();

    expect(res.status).toBe(200);
    expect(order.status).toBe("failed");
    expect(order.save).toHaveBeenCalled();
    expect(Product.updateOne).not.toHaveBeenCalled();
  });

  test("répond 200 même si aucune commande ne correspond au paiement", async () => {
    stripe.webhooks.constructEvent.mockReturnValue(
      makeEvent("payment_intent.succeeded", { id: "pi_inconnu", amount_received: 8900, metadata: {} })
    );
    Order.findOne.mockResolvedValue(null);

    const res = await sendWebhook();

    expect(res.status).toBe(200);
    expect(res.body.received).toBe(true);
    expect(Product.updateOne).not.toHaveBeenCalled();
  });
});