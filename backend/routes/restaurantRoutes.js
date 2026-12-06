
const express = require("express");
const router = express.Router();

const {
  createRestaurant,
  getAllRestaurants,
  getRestaurantById,
  updateRestaurant,
  deleteRestaurant
} = require("../controllers/restaurantController");

const { protect, authorize } = require("../middleware/authMiddleware");

// Public routes
router.get("/", getAllRestaurants);
router.get("/:id", getRestaurantById);

// Restaurant-owner routes
router.post("/", protect, authorize("restaurant"), createRestaurant);
router.put("/:id", protect, authorize("restaurant"), updateRestaurant);
router.delete("/:id", protect, authorize("restaurant"), deleteRestaurant);

module.exports = router;
