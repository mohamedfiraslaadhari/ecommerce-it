const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");

const productRoutes = require("./routes/productRoutes");
const cartRoutes = require("./routes/cartRoutes");
const orderRoutes = require("./routes/orderRoutes");
const authRoutes = require("./routes/authRoutes");
const { handleStripeWebhook } = require("./controllers/webhookController");

const app = express();

// Adresse du frontend autorisée (on retire les "/" en trop à la fin)
const allowedOrigin = (process.env.CLIENT_URL || "http://localhost:5173").replace(/\/+$/, "");

app.use(helmet());
app.use(
  cors({
    origin: allowedOrigin,
    allowedHeaders: ["Content-Type", "x-session-id", "Authorization"],
  })
);

// Journal des requêtes désactivé pendant les tests
if (process.env.NODE_ENV !== "test") {
  app.use(morgan("dev"));
}

// Le webhook Stripe doit recevoir le corps BRUT : cette route est déclarée avant express.json()
app.post(
  "/api/webhooks/stripe",
  express.raw({ type: "application/json" }),
  handleStripeWebhook
);

app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "API e-commerce opérationnelle" });
});

app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);

app.use((req, res) => {
  res.status(404).json({ message: "Route introuvable" });
});

module.exports = app;