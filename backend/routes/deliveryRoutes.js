
const express = require("express");
const router = express.Router();

const {
  getAssignedOrders,
  updateDeliveryStatus
} = require("../controllers/deliveryController");

const { protect, authorize } = require("../middleware/authMiddleware");

// View assigned orders
router.get(
  "/assigned",
  protect,
  authorize("delivery"),
  getAssignedOrders
);

// Update delivery status
router.put(
  "/:id/status",
  protect,
  authorize("delivery"),
  updateDeliveryStatus
);

module.exports = router;
