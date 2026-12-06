
const express = require("express");
const router = express.Router();
console.log("QUICKBITE ORDER ROUTES LOADED:", __filename);
const {
  placeOrder,
  getMyOrders,
  getOrderById,
  cancelOrder,
  getRestaurantOrders,
  updateRestaurantOrderStatus,
  getAvailableDeliveryOrders,
  getMyDeliveryOrders,
  acceptDeliveryOrder,
  updateDeliveryStatus,
  submitOrderFeedback
} = require("../controllers/orderController");

const { protect, authorize } = require("../middleware/authMiddleware");

// CUSTOMER ROUTES
router.post("/", protect, authorize("customer"), placeOrder);

router.get(
  "/my-orders",
  protect,
  authorize("customer"),
  getMyOrders
);

router.put(
  "/:id/cancel",
  protect,
  authorize("customer"),
  cancelOrder
);

router.post(
  "/:id/feedback",
  protect,
  authorize("customer"),
  submitOrderFeedback
);

// RESTAURANT ROUTES
router.get(
  "/restaurant",
  protect,
  authorize("restaurant"),
  getRestaurantOrders
);

router.put(
  "/restaurant/:id/status",
  protect,
  authorize("restaurant"),
  updateRestaurantOrderStatus
);

// DELIVERY AGENT ROUTES
router.get(
  "/delivery/available",
  protect,
  authorize("delivery"),
  getAvailableDeliveryOrders
);

router.get(
  "/delivery/my-orders",
  protect,
  authorize("delivery"),
  getMyDeliveryOrders
);

router.put(
  "/delivery/:id/accept",
  protect,
  authorize("delivery"),
  acceptDeliveryOrder
);

router.put(
  "/delivery/:id/status",
  protect,
  authorize("delivery"),
  updateDeliveryStatus
);
router.get("/test", (req, res) => {
  res.json({
    success: true,
    message: "Order routes are working"
  });
});
// SINGLE ORDER ROUTE - KEEP LAST
router.get("/:id", protect, getOrderById);

module.exports = router;
