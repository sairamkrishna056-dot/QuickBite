
const Restaurant = require("../models/Restaurant");

// Create a restaurant
const createRestaurant = async (req, res) => {
  try {
    const { name, description, address, image, cuisines } = req.body;

    if (!name || !address) {
      return res.status(400).json({
        message: "Restaurant name and address are required"
      });
    }

    const restaurant = await Restaurant.create({
      name,
      description,
      address,
      image,
      cuisines,
      owner: req.user._id
    });

    res.status(201).json({
      message: "Restaurant created successfully",
      restaurant
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to create restaurant",
      error: error.message
    });
  }
};

// Get all restaurants
const getAllRestaurants = async (req, res) => {
  try {
    const restaurants = await Restaurant.find()
      .populate("owner", "name email");

    res.status(200).json({
      count: restaurants.length,
      restaurants
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch restaurants",
      error: error.message
    });
  }
};

// Get one restaurant
const getRestaurantById = async (req, res) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id)
      .populate("owner", "name email");

    if (!restaurant) {
      return res.status(404).json({
        message: "Restaurant not found"
      });
    }

    res.status(200).json({ restaurant });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch restaurant",
      error: error.message
    });
  }
};

// Update restaurant
const updateRestaurant = async (req, res) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id);

    if (!restaurant) {
      return res.status(404).json({
        message: "Restaurant not found"
      });
    }

    if (restaurant.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: "You can only update your own restaurant"
      });
    }

    const allowedFields = [
      "name",
      "description",
      "address",
      "image",
      "cuisines",
      "isOpen"
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        restaurant[field] = req.body[field];
      }
    });

    await restaurant.save();

    res.status(200).json({
      message: "Restaurant updated successfully",
      restaurant
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to update restaurant",
      error: error.message
    });
  }
};

// Delete restaurant
const deleteRestaurant = async (req, res) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id);

    if (!restaurant) {
      return res.status(404).json({
        message: "Restaurant not found"
      });
    }

    if (restaurant.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: "You can only delete your own restaurant"
      });
    }

    await restaurant.deleteOne();

    res.status(200).json({
      message: "Restaurant deleted successfully"
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to delete restaurant",
      error: error.message
    });
  }
};

module.exports = {
  createRestaurant,
  getAllRestaurants,
  getRestaurantById,
  updateRestaurant,
  deleteRestaurant
};
