const express = require("express");
const {
  createCheckout,
  getOrderById,
} = require("../controllers/orderController");

const router = express.Router();

router.post("/checkout", createCheckout);
router.get("/:id", getOrderById);

module.exports = router;