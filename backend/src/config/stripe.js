const Stripe = require("stripe");

if (!process.env.STRIPE_SECRET_KEY) {
  console.warn(
    "STRIPE_SECRET_KEY est absente : les paiements ne fonctionneront pas"
  );
}

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "sk_test_missing");

module.exports = stripe;