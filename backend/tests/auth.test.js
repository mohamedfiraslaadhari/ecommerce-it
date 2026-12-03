const request = require("supertest");
const jwt = require("jsonwebtoken");

process.env.JWT_SECRET = "secret-de-test";

jest.mock("../src/models/User", () => ({
  findOne: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
}));
jest.mock("../src/models/Order", () => ({
  updateMany: jest.fn(),
  find: jest.fn(),
  create: jest.fn(),
  findById: jest.fn(),
  findOne: jest.fn(),
}));
jest.mock("../src/models/Cart", () => ({
  updateOne: jest.fn(),
  findOne: jest.fn(),
}));
jest.mock("../src/config/stripe", () => ({
  paymentIntents: { create: jest.fn() },
  webhooks: { constructEvent: jest.fn() },
}));

const app = require("../src/app");
const User = require("../src/models/User");
const Order = require("../src/models/Order");
const Cart = require("../src/models/Cart");

const SESSION = "session-test";
const USER_ID = "507f1f77bcf86cd799439031";

const makeUser = (overrides = {}) => ({
  _id: USER_ID,
  name: "Firas",
  email: "firas@test.com",
  role: "customer",
  comparePassword: jest.fn(),
  ...overrides,
});

const tokenFor = (id = USER_ID) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "1h" });

// Simule User.findOne(...).select(...)
const mockLoginLookup = (user) => {
  User.findOne.mockReturnValue({ select: jest.fn().mockResolvedValue(user) });
};

// Simule Order.find(...).sort(...).limit(...)
const mockOrdersFind = (result) => {
  Order.find.mockReturnValue({
    sort: jest.fn().mockReturnValue({ limit: jest.fn().mockResolvedValue(result) }),
  });
};

beforeEach(() => {
  jest.resetAllMocks();
  Order.updateMany.mockResolvedValue({});
  Cart.updateOne.mockResolvedValue({});
});

describe("POST /api/auth/register", () => {
  test("répond 400 si le nom est manquant", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ email: "firas@test.com", password: "motdepasse1" });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Le nom est obligatoire");
  });

  test("répond 400 si l'email est invalide", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ name: "Firas", email: "pas-un-email", password: "motdepasse1" });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Adresse email invalide");
  });

  test("répond 400 si le mot de passe est trop court", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ name: "Firas", email: "firas@test.com", password: "court" });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Le mot de passe doit contenir au moins 8 caractères");
  });

  test("répond 409 si l'email est déjà utilisé", async () => {
    User.findOne.mockResolvedValue(makeUser());

    const res = await request(app)
      .post("/api/auth/register")
      .send({ name: "Firas", email: "firas@test.com", password: "motdepasse1" });

    expect(res.status).toBe(409);
    expect(User.create).not.toHaveBeenCalled();
  });

  test("crée le compte, renvoie un jeton et rattache la session au compte", async () => {
    User.findOne.mockResolvedValue(null);
    User.create.mockResolvedValue(makeUser());

    const res = await request(app)
      .post("/api/auth/register")
      .set("x-session-id", SESSION)
      .send({ name: "Firas", email: "Firas@Test.com", password: "motdepasse1" });

    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe("firas@test.com");
    expect(res.body.user.password).toBeUndefined();
    expect(jwt.verify(res.body.token, process.env.JWT_SECRET).id).toBe(USER_ID);
    expect(User.create).toHaveBeenCalledWith(
      expect.objectContaining({ email: "firas@test.com", password: "motdepasse1" })
    );
    expect(Order.updateMany).toHaveBeenCalledWith(
      { sessionId: SESSION, user: null },
      { user: USER_ID }
    );
    expect(Cart.updateOne).toHaveBeenCalledWith(
      { sessionId: SESSION, user: null },
      { user: USER_ID }
    );
  });
});

describe("POST /api/auth/login", () => {
  test("répond 400 si l'email ou le mot de passe manque", async () => {
    const res = await request(app).post("/api/auth/login").send({ email: "firas@test.com" });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Email et mot de passe obligatoires");
  });

  test("répond 401 si l'email est inconnu", async () => {
    mockLoginLookup(null);

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "inconnu@test.com", password: "motdepasse1" });

    expect(res.status).toBe(401);
    expect(res.body.message).toBe("Email ou mot de passe incorrect");
  });

  test("répond 401 si le mot de passe est faux", async () => {
    const user = makeUser();
    user.comparePassword.mockResolvedValue(false);
    mockLoginLookup(user);

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "firas@test.com", password: "mauvais-mot-de-passe" });

    expect(res.status).toBe(401);
    expect(res.body.token).toBeUndefined();
  });

  test("renvoie un jeton quand les identifiants sont corrects", async () => {
    const user = makeUser();
    user.comparePassword.mockResolvedValue(true);
    mockLoginLookup(user);

    const res = await request(app)
      .post("/api/auth/login")
      .set("x-session-id", SESSION)
      .send({ email: "firas@test.com", password: "motdepasse1" });

    expect(res.status).toBe(200);
    expect(res.body.user.name).toBe("Firas");
    expect(jwt.verify(res.body.token, process.env.JWT_SECRET).id).toBe(USER_ID);
    expect(Order.updateMany).toHaveBeenCalled();
  });
});

describe("GET /api/auth/me", () => {
  test("répond 401 sans jeton", async () => {
    const res = await request(app).get("/api/auth/me");

    expect(res.status).toBe(401);
    expect(res.body.message).toBe("Authentification requise");
  });

  test("répond 401 avec un jeton invalide", async () => {
    const res = await request(app).get("/api/auth/me").set("Authorization", "Bearer faux-jeton");

    expect(res.status).toBe(401);
  });

  test("renvoie l'utilisateur correspondant au jeton", async () => {
    User.findById.mockResolvedValue(makeUser());

    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${tokenFor()}`);

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe("firas@test.com");
  });
});

describe("GET /api/orders avec un compte", () => {
  test("renvoie les commandes du compte connecté, sans identifiant de session", async () => {
    mockOrdersFind([{ _id: "o1", status: "paid" }]);

    const res = await request(app)
      .get("/api/orders")
      .set("Authorization", `Bearer ${tokenFor()}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(Order.find).toHaveBeenCalledWith(expect.objectContaining({ user: USER_ID }));
  });

  test("ignore un jeton invalide et utilise la session du visiteur", async () => {
    mockOrdersFind([]);

    const res = await request(app)
      .get("/api/orders")
      .set("Authorization", "Bearer faux-jeton")
      .set("x-session-id", SESSION);

    expect(res.status).toBe(200);
    expect(Order.find).toHaveBeenCalledWith(expect.objectContaining({ sessionId: SESSION }));
  });
});