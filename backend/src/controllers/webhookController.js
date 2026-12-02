const Order = require("../models/Order");
const Product = require("../models/Product");
const stripe = require("../config/stripe");

const arrondir = (nombre) => Math.round(nombre * 100) / 100;
const versCentimes = (montant) => Math.round(montant * 100);

// Retrouve la commande liée à un paiement Stripe
const findOrder = async (paymentIntent) => {
  let order = await Order.findOne({ stripePaymentIntentId: paymentIntent.id });

  if (!order && paymentIntent.metadata && paymentIntent.metadata.orderId) {
    order = await Order.findById(paymentIntent.metadata.orderId);
  }

  return order;
};

// Retire du stock les quantités vendues (le stock ne descend jamais sous 0)
const decrementStock = async (order) => {
  for (const item of order.items || []) {
    await Product.updateOne({ _id: item.product }, [
      { $set: { stock: { $max: [0, { $subtract: ["$stock", item.quantity] }] } } },
    ]);
  }
};

// Paiement réussi : la commande passe de "pending" à "paid" et le stock est mis à jour
const markOrderPaid = async (paymentIntent) => {
  const order = await findOrder(paymentIntent);

  if (!order) {
    console.warn(`Webhook : aucune commande pour le paiement ${paymentIntent.id}`);
    return;
  }

  // Stripe peut renvoyer le même événement plusieurs fois : on ne traite qu'une fois
  if (order.status === "paid") {
    return;
  }

  // Sécurité : le montant réellement payé doit correspondre à la commande
  if (paymentIntent.amount_received !== versCentimes(arrondir(order.totalAmount))) {
    console.error(
      `Webhook : montant inattendu pour la commande ${order._id} (reçu : ${paymentIntent.amount_received})`
    );
    return;
  }

  order.status = "paid";
  await order.save();
  console.log(`Commande ${order._id} payée`);

  // Le paiement est déjà enregistré : une erreur de stock ne doit pas faire échouer le webhook
  try {
    await decrementStock(order);
  } catch (error) {
    console.error(`Webhook : stock non mis à jour pour la commande ${order._id} (${error.message})`);
  }
};

// Paiement échoué : la commande passe à "failed" (si elle est encore en attente)
const markOrderFailed = async (paymentIntent) => {
  const order = await findOrder(paymentIntent);

  if (!order || order.status !== "pending") {
    return;
  }

  order.status = "failed";
  await order.save();
  console.log(`Commande ${order._id} : paiement échoué`);
};

// POST /api/webhooks/stripe : appelé par Stripe (le corps de la requête doit rester brut)
const handleStripeWebhook = async (req, res) => {
  const signature = req.header("stripe-signature");
  let event;

  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (error) {
    console.error(`Webhook : signature invalide (${error.message})`);
    return res.status(400).json({ message: "Signature du webhook invalide" });
  }

  try {
    switch (event.type) {
      case "payment_intent.succeeded":
        await markOrderPaid(event.data.object);
        break;
      case "payment_intent.payment_failed":
        await markOrderFailed(event.data.object);
        break;
      default:
        break;
    }

    res.json({ received: true });
  } catch (error) {
    console.error(`Webhook : erreur de traitement (${error.message})`);
    res.status(500).json({ message: "Erreur lors du traitement du webhook" });
  }
};

module.exports = { handleStripeWebhook };