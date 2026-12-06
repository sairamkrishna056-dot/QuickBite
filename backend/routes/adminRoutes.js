
const express = require("express");
const router = express.Router();

// Import admin controller functions
const {
  getDashboardStats,
  getAllUsers,
  getAllRestaurants,
  getAllOrders,
  updateUserStatus,
  updateRestaurantStatus,
  getAllFoods,
  updateFoodAvailability
} = require("../controllers/adminController");

// Import authentication middleware
const { protect, authorize } = require("../middleware/authMiddleware");

// Protect all admin routes
router.use(protect, authorize("admin"));

// Admin dashboard
router.get("/dashboard", getDashboardStats);

// User management
router.get("/users", getAllUsers);
router.put("/users/:id/status", updateUserStatus);

// Restaurant management
router.get("/restaurants", getAllRestaurants);
router.put("/restaurants/:id/status", updateRestaurantStatus);

// Order management
router.get("/orders", getAllOrders);

// Food management
router.get("/foods", getAllFoods);
router.put("/foods/:id/availability", updateFoodAvailability);

module.exports = router;
