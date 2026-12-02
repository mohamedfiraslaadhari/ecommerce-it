const express = require("express");
const {
  createCheckout,
  getMyOrders,
  getOrderById,
} = require("../controllers/orderController");

const router = express.Router();

router.post("/checkout", createCheckout);
router.get("/", getMyOrders);
router.get("/:id", getOrderById);

module.exports = router;