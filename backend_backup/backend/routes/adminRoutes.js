const express = require("express");
const router = express.Router();

const adminOnly = require("../middleware/adminMiddleware");
const {
  getDashboardStats,
  getAllUsers,
  updateUserStatus,
  getAllRestaurants,
  createRestaurant,
  updateRestaurant,
  updateRestaurantStatus,
  getAllDeliveryAgents,
  createDeliveryAgent,
  updateDeliveryAgent,
  getAllOrders,
  getOrderDetails,
  getAllFoods,
  updateFoodAvailability
} = require("../controllers/adminController");

router.use(adminOnly);

router.get("/dashboard", getDashboardStats);

router.get("/users", getAllUsers);
router.put("/users/:id/status", updateUserStatus);

router.get("/restaurants", getAllRestaurants);
router.post("/restaurants", createRestaurant);
router.put("/restaurants/:id", updateRestaurant);
router.put("/restaurants/:id/status", updateRestaurantStatus);

router.get("/delivery-agents", getAllDeliveryAgents);
router.post("/delivery-agents", createDeliveryAgent);
router.put("/delivery-agents/:id", updateDeliveryAgent);

router.get("/orders", getAllOrders);
router.get("/orders/:id", getOrderDetails);

router.get("/foods", getAllFoods);
router.put("/foods/:id/availability", updateFoodAvailability);

module.exports = router;
