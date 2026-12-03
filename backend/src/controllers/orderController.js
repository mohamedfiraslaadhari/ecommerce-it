const mongoose = require("mongoose");
const Cart = require("../models/Cart");
const Order = require("../models/Order");
const stripe = require("../config/stripe");

const CURRENCY = "eur";
// Une commande "en attente" reste visible 30 minutes (paiement en cours)
const PENDING_VISIBLE_MS = 30 * 60 * 1000;

const arrondir = (nombre) => Math.round(nombre * 100) / 100;
const versCentimes = (montant) => Math.round(montant * 100);

// POST /api/orders/checkout : crée la commande "pending" et l'intention de paiement Stripe
const createCheckout = async (req, res) => {
  try {
    const sessionId = (req.header("x-session-id") || "").trim();
    if (!sessionId) {
      return res.status(400).json({ message: "En-tête x-session-id manquant" });
    }

    const customerEmail = String((req.body || {}).customerEmail || "")
      .trim()
      .toLowerCase();
    if (customerEmail && !/^\S+@\S+\.\S+$/.test(customerEmail)) {
      return res.status(400).json({ message: "Adresse email invalide" });
    }

    const cart = await Cart.findOne({ sessionId }).populate("items.product");
    const validItems = cart ? cart.items.filter((item) => item.product) : [];

    if (validItems.length === 0) {
      return res.status(400).json({ message: "Le panier est vide" });
    }

    for (const item of validItems) {
      if (item.quantity > item.product.stock) {
        return res.status(400).json({
          message: `Stock insuffisant pour « ${item.product.name} » (disponible : ${item.product.stock})`,
        });
      }
    }

    // Le montant est calculé côté serveur à partir des prix de la base
    const orderItems = validItems.map((item) => ({
      product: item.product._id,
      name: item.product.name,
      price: item.product.price,
      quantity: item.quantity,
    }));

    const totalAmount = arrondir(
      orderItems.reduce((total, item) => total + item.price * item.quantity, 0)
    );

    // La commande est liée au visiteur (session) et, s'il est connecté, à son compte
    const order = await Order.create({
      sessionId,
      user: req.userId || null,
      customerEmail,
      items: orderItems,
      totalAmount,
      status: "pending",
    });

    try {
      const paymentIntent = await stripe.paymentIntents.create({
        amount: versCentimes(totalAmount),
        currency: CURRENCY,
        automatic_payment_methods: { enabled: true },
        receipt_email: customerEmail || undefined,
        metadata: { orderId: order._id.toString() },
      });

      order.stripePaymentIntentId = paymentIntent.id;
      await order.save();

      return res.status(201).json({
        orderId: order._id,
        clientSecret: paymentIntent.client_secret,
        totalAmount,
        currency: CURRENCY,
      });
    } catch (stripeError) {
      order.status = "failed";
      await order.save();
      return res.status(502).json({
        message: "Erreur lors de la création du paiement",
        error: stripeError.message,
      });
    }
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
};

// GET /api/orders : commandes du compte (si connecté) ou du visiteur (x-session-id), récentes d'abord
const getMyOrders = async (req, res) => {
  try {
    const sessionId = (req.header("x-session-id") || "").trim();

    if (!req.userId && !sessionId) {
      return res.status(400).json({ message: "En-tête x-session-id manquant" });
    }

    const owner = req.userId ? { user: req.userId } : { sessionId };
    const recentLimit = new Date(Date.now() - PENDING_VISIBLE_MS);

    const orders = await Order.find({
      ...owner,
      $or: [
        { status: "paid" },
        { status: "pending", createdAt: { $gte: recentLimit } },
      ],
    })
      .sort({ createdAt: -1 })
      .limit(50);

    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
};

// GET /api/orders/:id : consulter une commande (page de confirmation)
const getOrderById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Identifiant de commande invalide" });
    }

    const order = await Order.findById(id);
    if (!order) {
      return res.status(404).json({ message: "Commande introuvable" });
    }

    res.json(order);
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
};

module.exports = { createCheckout, getMyOrders, getOrderById };