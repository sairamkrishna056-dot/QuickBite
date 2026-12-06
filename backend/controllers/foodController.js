
const Food = require("../models/Food");
const Restaurant = require("../models/Restaurant");

// Add food item
const addFood = async (req, res) => {
  try {
    const { name, description, price, category, image } = req.body;
    const { restaurantId } = req.params;

    if (!name || price === undefined || !category) {
      return res.status(400).json({
        message: "Name, price and category are required"
      });
    }

    const restaurant = await Restaurant.findById(restaurantId);

    if (!restaurant) {
      return res.status(404).json({
        message: "Restaurant not found"
      });
    }

    if (restaurant.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: "You can only manage your own restaurant"
      });
    }

    const food = await Food.create({
      restaurant: restaurantId,
      name,
      description,
      price,
      category,
      image
    });

    res.status(201).json({
      message: "Food item added successfully",
      food
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to add food item",
      error: error.message
    });
  }
};

// Get food items of a restaurant
const getRestaurantFoods = async (req, res) => {
  try {
    const foods = await Food.find({
      restaurant: req.params.restaurantId
    });

    res.status(200).json({
      count: foods.length,
      foods
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch food items",
      error: error.message
    });
  }
};

// Update food item
const updateFood = async (req, res) => {
  try {
    const food = await Food.findById(req.params.foodId);

    if (!food) {
      return res.status(404).json({
        message: "Food item not found"
      });
    }

    const restaurant = await Restaurant.findById(food.restaurant);

    if (!restaurant || restaurant.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: "You can only update your own food items"
      });
    }

    const allowedFields = [
      "name",
      "description",
      "price",
      "category",
      "image",
      "isAvailable"
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        food[field] = req.body[field];
      }
    });

    await food.save();

    res.status(200).json({
      message: "Food item updated successfully",
      food
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to update food item",
      error: error.message
    });
  }
};

// Delete food item
const deleteFood = async (req, res) => {
  try {
    const food = await Food.findById(req.params.foodId);

    if (!food) {
      return res.status(404).json({
        message: "Food item not found"
      });
    }

    const restaurant = await Restaurant.findById(food.restaurant);

    if (!restaurant || restaurant.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: "You can only delete your own food items"
      });
    }

    await food.deleteOne();

    res.status(200).json({
      message: "Food item deleted successfully"
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to delete food item",
      error: error.message
    });
  }
};

module.exports = {
  addFood,
  getRestaurantFoods,
  updateFood,
  deleteFood
};
