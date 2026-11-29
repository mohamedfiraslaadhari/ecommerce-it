const request = require("supertest");

jest.mock("../src/models/Order", () => ({
  findOne: jest.fn(),
  findById: jest.fn(),
}));
jest.mock("../src/config/stripe", () => ({
  paymentIntents: { create: jest.fn() },
  webhooks: { constructEvent: jest.fn() },
}));

const app = require("../src/app");
const Order = require("../src/models/Order");
const stripe = require("../src/config/stripe");

const makeEvent = (type, object) => ({ type, data: { object } });

// Envoie un corps brut avec une fausse signature (la vérification est simulée)
const sendWebhook = () =>
  request(app)
    .post("/api/webhooks/stripe")
    .set("Content-Type", "application/json")
    .set("stripe-signature", "t=1,v1=fausse")
    .send("{}");

beforeEach(() => {
  jest.resetAllMocks();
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
    const order = { _id: "o1", status: "pending", totalAmount: 89, save: jest.fn().mockResolvedValue() };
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

  test("ignore un événement déjà traité (idempotence)", async () => {
    const order = { _id: "o1", status: "paid", totalAmount: 89, save: jest.fn() };
    stripe.webhooks.constructEvent.mockReturnValue(
      makeEvent("payment_intent.succeeded", { id: "pi_1", amount_received: 8900, metadata: {} })
    );
    Order.findOne.mockResolvedValue(order);

    const res = await sendWebhook();

    expect(res.status).toBe(200);
    expect(order.save).not.toHaveBeenCalled();
  });

  test("refuse de marquer payée une commande si le montant ne correspond pas", async () => {
    const order = { _id: "o1", status: "pending", totalAmount: 89, save: jest.fn() };
    stripe.webhooks.constructEvent.mockReturnValue(
      makeEvent("payment_intent.succeeded", { id: "pi_1", amount_received: 100, metadata: {} })
    );
    Order.findOne.mockResolvedValue(order);

    const res = await sendWebhook();

    expect(res.status).toBe(200);
    expect(order.status).toBe("pending");
    expect(order.save).not.toHaveBeenCalled();
  });

  test("passe la commande à failed après un paiement échoué", async () => {
    const order = { _id: "o1", status: "pending", totalAmount: 89, save: jest.fn().mockResolvedValue() };
    stripe.webhooks.constructEvent.mockReturnValue(
      makeEvent("payment_intent.payment_failed", { id: "pi_1", metadata: {} })
    );
    Order.findOne.mockResolvedValue(order);

    const res = await sendWebhook();

    expect(res.status).toBe(200);
    expect(order.status).toBe("failed");
    expect(order.save).toHaveBeenCalled();
  });

  test("répond 200 même si aucune commande ne correspond au paiement", async () => {
    stripe.webhooks.constructEvent.mockReturnValue(
      makeEvent("payment_intent.succeeded", { id: "pi_inconnu", amount_received: 8900, metadata: {} })
    );
    Order.findOne.mockResolvedValue(null);

    const res = await sendWebhook();

    expect(res.status).toBe(200);
    expect(res.body.received).toBe(true);
  });
});