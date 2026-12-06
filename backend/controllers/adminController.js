
const User = require("../models/User");
const Restaurant = require("../models/Restaurant");
const Food = require("../models/Food");
const Order = require("../models/Order");

// 1. Admin Dashboard Statistics
const getDashboardStats = async (req, res) => {
  try {
    const [
      totalUsers,
      totalCustomers,
      totalRestaurants,
      totalDeliveryPartners,
      totalFoods,
      totalOrders,
      deliveredOrders,
      pendingOrders,
      revenue
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: "customer" }),
      Restaurant.countDocuments(),
      User.countDocuments({ role: "delivery" }),
      Food.countDocuments(),
      Order.countDocuments(),
      Order.countDocuments({ status: "Delivered" }),
      Order.countDocuments({
        status: { $nin: ["Delivered", "Cancelled", "Rejected"] }
      }),
      Order.aggregate([
        { $match: { paymentStatus: "Paid" } },
        { $group: { _id: null, total: { $sum: "$totalAmount" } } }
      ])
    ]);

    res.status(200).json({
      totalUsers,
      totalCustomers,
      totalRestaurants,
      totalDeliveryPartners,
      totalFoods,
      totalOrders,
      deliveredOrders,
      pendingOrders,
      totalRevenue: revenue[0]?.total || 0
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch dashboard statistics",
      error: error.message
    });
  }
};

// 2. Get All Users
const getAllUsers = async (req, res) => {
  try {
    const users = await User.find().select("-password");

    res.status(200).json({
      count: users.length,
      users
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch users",
      error: error.message
    });
  }
};

// 3. Get All Restaurants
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

// 4. Get All Orders
const getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find()
      .populate("customer", "name email phone")
      .populate("restaurant", "name address")
      .populate("deliveryPartner", "name email phone")
      .sort({ createdAt: -1 });

    res.status(200).json({
      count: orders.length,
      orders
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch orders",
      error: error.message
    });
  }
};

const updateUserStatus = async (req, res) => {
  try {
    const { isActive } = req.body;

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        message: "isActive must be true or false"
      });
    }

    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    if (user.role === "admin") {
      return res.status(403).json({
        message: "Admin accounts cannot be deactivated here"
      });
    }

    user.isActive = isActive;
    await user.save();

    res.status(200).json({
      message: "User status updated successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        isActive: user.isActive
      }
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to update user status",
      error: error.message
    });
  }
};

const updateRestaurantStatus = async (req, res) => {
  try {
    const { isOpen } = req.body;

    if (typeof isOpen !== "boolean") {
      return res.status(400).json({
        message: "isOpen must be true or false"
      });
    }

    const restaurant = await Restaurant.findById(req.params.id);

    if (!restaurant) {
      return res.status(404).json({
        message: "Restaurant not found"
      });
    }

    restaurant.isOpen = isOpen;
    await restaurant.save();

    res.status(200).json({
      message: "Restaurant status updated successfully",
      restaurant: {
        id: restaurant._id,
        name: restaurant.name,
        isOpen: restaurant.isOpen
      }
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to update restaurant status",
      error: error.message
    });
  }
};


// 7. Get All Food Items
const getAllFoods = async (req, res) => {
  try {
    const foods = await Food.find()
      .populate("restaurant", "name address")
      .sort({ createdAt: -1 });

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


// 8. Update Food Availability
const updateFoodAvailability = async (req, res) => {
  try {
    const { isAvailable } = req.body;

    if (typeof isAvailable !== "boolean") {
      return res.status(400).json({
        message: "isAvailable must be true or false"
      });
    }

    const food = await Food.findById(req.params.id);

    if (!food) {
      return res.status(404).json({
        message: "Food item not found"
      });
    }

    food.isAvailable = isAvailable;
    await food.save();

    res.status(200).json({
      message: "Food availability updated successfully",
      food: {
        id: food._id,
        name: food.name,
        isAvailable: food.isAvailable
      }
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to update food availability",
      error: error.message
    });
  }
};


module.exports = {
  getDashboardStats,
  getAllUsers,
  getAllRestaurants,
  getAllOrders,
  updateUserStatus,
  updateRestaurantStatus,
  getAllFoods,
  updateFoodAvailability
};
