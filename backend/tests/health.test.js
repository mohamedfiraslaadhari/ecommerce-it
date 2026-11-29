const request = require("supertest");
const app = require("../src/app");

describe("API de base", () => {
  test("GET /api/health répond 200 avec un message", async () => {
    const res = await request(app).get("/api/health");

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
  });

  test("une route inconnue répond 404", async () => {
    const res = await request(app).get("/api/nimportequoi");

    expect(res.status).toBe(404);
    expect(res.body.message).toBe("Route introuvable");
  });
});