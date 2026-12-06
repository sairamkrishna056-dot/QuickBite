
const express = require("express");
const router = express.Router();

const {
  addFood,
  getRestaurantFoods,
  updateFood,
  deleteFood
} = require("../controllers/foodController");

const { protect, authorize } = require("../middleware/authMiddleware");

router.get("/restaurant/:restaurantId", getRestaurantFoods);

router.post(
  "/restaurant/:restaurantId",
  protect,
  authorize("restaurant"),
  addFood
);

router.put(
  "/:foodId",
  protect,
  authorize("restaurant"),
  updateFood
);

router.delete(
  "/:foodId",
  protect,
  authorize("restaurant"),
  deleteFood
);

module.exports = router;
