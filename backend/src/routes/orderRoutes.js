const express = require("express");
const {
  createCheckout,
  getMyOrders,
  getOrderById,
} = require("../controllers/orderController");
const { optionalAuth } = require("../middleware/auth");

const router = express.Router();

// Identifie l'utilisateur connecté (s'il y en a un) pour toutes les routes de commande
router.use(optionalAuth);

router.post("/checkout", createCheckout);
router.get("/", getMyOrders);
router.get("/:id", getOrderById);

module.exports = router;