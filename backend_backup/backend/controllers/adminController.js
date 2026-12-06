const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const Restaurant = require("../models/Restaurant");
const Food = require("../models/Food");
const Order = require("../models/Order");

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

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
      cancelledOrders,
      paidRevenue,
      deliveredOrderValue
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: "customer" }),
      Restaurant.countDocuments(),
      User.countDocuments({ role: "delivery" }),
      Food.countDocuments(),
      Order.countDocuments(),
      Order.countDocuments({ status: "Delivered" }),
      Order.countDocuments({ status: { $nin: ["Delivered", "Cancelled", "Rejected"] } }),
      Order.countDocuments({ status: { $in: ["Cancelled", "Rejected"] } }),
      Order.aggregate([
        { $match: { paymentStatus: "Paid" } },
        { $group: { _id: null, total: { $sum: "$totalAmount" } } }
      ]),
      Order.aggregate([
        { $match: { status: "Delivered" } },
        { $group: { _id: null, total: { $sum: "$totalAmount" } } }
      ])
    ]);

    return res.status(200).json({
      totalUsers,
      totalCustomers,
      totalRestaurants,
      totalDeliveryPartners,
      totalFoods,
      totalOrders,
      deliveredOrders,
      pendingOrders,
      cancelledOrders,
      // COD orders remain Pending in the current order flow unless another
      // process marks them Paid. Do not mislabel delivered order value as cash collected.
      totalRevenue: paidRevenue[0]?.total || 0,
      deliveredOrderValue: deliveredOrderValue[0]?.total || 0
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch dashboard statistics", error: error.message });
  }
};

const getAllUsers = async (req, res) => {
  try {
    const { role, search, active, page = 1, limit = 50 } = req.query;
    const filter = {};
    if (role && ["customer", "restaurant", "delivery", "admin"].includes(role)) filter.role = role;
    if (active === "true") filter.isActive = true;
    if (active === "false") filter.isActive = false;
    if (search) {
      const regex = new RegExp(escapeRegex(String(search).trim()), "i");
      filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
    }
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
    const [users, count] = await Promise.all([
      User.find(filter).select("-password").sort({ createdAt: -1 }).skip((pageNum - 1) * limitNum).limit(limitNum),
      User.countDocuments(filter)
    ]);
    return res.status(200).json({ count, page: pageNum, pages: Math.ceil(count / limitNum), users });
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch users", error: error.message });
  }
};

const updateUserStatus = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid user ID" });
    const { isActive } = req.body;
    if (typeof isActive !== "boolean") return res.status(400).json({ message: "isActive must be true or false" });
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    if (user.role === "admin") return res.status(403).json({ message: "Admin accounts cannot be deactivated here" });
    user.isActive = isActive;
    await user.save();
    return res.status(200).json({
      message: "User status updated successfully",
      user: { id: user._id, name: user.name, email: user.email, role: user.role, isActive: user.isActive }
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to update user status", error: error.message });
  }
};

const getAllRestaurants = async (req, res) => {
  try {
    const { search, open } = req.query;
    const filter = {};
    if (open === "true") filter.isOpen = true;
    if (open === "false") filter.isOpen = false;
    if (search) filter.name = new RegExp(escapeRegex(String(search).trim()), "i");
    const restaurants = await Restaurant.find(filter)
      .populate("owner", "name email phone isActive")
      .sort({ createdAt: -1 });
    return res.status(200).json({ count: restaurants.length, restaurants });
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch restaurants", error: error.message });
  }
};

const createRestaurant = async (req, res) => {
  try {
    const { name, owner, description, address, image, cuisines, isOpen } = req.body;
    if (!name || !owner || !address) {
      return res.status(400).json({ message: "name, owner (restaurant-owner user ID), and address are required" });
    }
    if (!isValidId(owner)) return res.status(400).json({ message: "Invalid restaurant owner ID" });
    const ownerUser = await User.findOne({ _id: owner, role: "restaurant", isActive: true });
    if (!ownerUser) return res.status(400).json({ message: "An active user with the restaurant role must be selected as owner" });
    const restaurant = await Restaurant.create({
      name: String(name).trim(),
      owner,
      description: description || "",
      address: String(address).trim(),
      image: image || "",
      cuisines: Array.isArray(cuisines) ? cuisines : [],
      ...(typeof isOpen === "boolean" ? { isOpen } : {})
    });
    await restaurant.populate("owner", "name email");
    return res.status(201).json({ message: "Restaurant created successfully", restaurant });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: "A record with this unique value already exists" });
    return res.status(500).json({ message: "Failed to create restaurant", error: error.message });
  }
};

const updateRestaurant = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid restaurant ID" });
    const allowed = ["name", "description", "address", "image", "cuisines", "owner"];
    const updates = {};
    for (const key of allowed) if (req.body[key] !== undefined) updates[key] = req.body[key];
    if (Object.keys(updates).length === 0) return res.status(400).json({ message: "No editable restaurant fields provided" });
    if (updates.owner !== undefined) {
      if (!isValidId(updates.owner)) return res.status(400).json({ message: "Invalid restaurant owner ID" });
      const ownerUser = await User.findOne({ _id: updates.owner, role: "restaurant", isActive: true });
      if (!ownerUser) return res.status(400).json({ message: "Owner must be an active restaurant-role user" });
    }
    if (updates.name !== undefined) updates.name = String(updates.name).trim();
    if (updates.address !== undefined) updates.address = String(updates.address).trim();
    if (updates.cuisines !== undefined && !Array.isArray(updates.cuisines)) return res.status(400).json({ message: "cuisines must be an array" });
    const restaurant = await Restaurant.findByIdAndUpdate(req.params.id, { $set: updates }, { new: true, runValidators: true }).populate("owner", "name email");
    if (!restaurant) return res.status(404).json({ message: "Restaurant not found" });
    return res.status(200).json({ message: "Restaurant updated successfully", restaurant });
  } catch (error) {
    return res.status(500).json({ message: "Failed to update restaurant", error: error.message });
  }
};

const updateRestaurantStatus = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid restaurant ID" });
    const { isOpen } = req.body;
    if (typeof isOpen !== "boolean") return res.status(400).json({ message: "isOpen must be true or false" });
    const restaurant = await Restaurant.findByIdAndUpdate(req.params.id, { $set: { isOpen } }, { new: true, runValidators: true });
    if (!restaurant) return res.status(404).json({ message: "Restaurant not found" });
    return res.status(200).json({ message: "Restaurant status updated successfully", restaurant });
  } catch (error) {
    return res.status(500).json({ message: "Failed to update restaurant status", error: error.message });
  }
};

const getAllDeliveryAgents = async (req, res) => {
  try {
    const { search, active } = req.query;
    const filter = { role: "delivery" };
    if (active === "true") filter.isActive = true;
    if (active === "false") filter.isActive = false;
    if (search) {
      const regex = new RegExp(escapeRegex(String(search).trim()), "i");
      filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
    }
    const agents = await User.find(filter).select("-password").sort({ createdAt: -1 });
    return res.status(200).json({ count: agents.length, deliveryAgents: agents });
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch delivery agents", error: error.message });
  }
};

const createDeliveryAgent = async (req, res) => {
  try {
    const { name, email, password, phone, address } = req.body;
    if (!name || !email || !password) return res.status(400).json({ message: "name, email and password are required" });
    if (String(password).length < 8) return res.status(400).json({ message: "Password must contain at least 8 characters" });
    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) return res.status(409).json({ message: "Email is already registered" });
    const hashedPassword = await bcrypt.hash(password, 12);
    const agent = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password: hashedPassword,
      phone: phone || "",
      address: address || "",
      role: "delivery"
    });
    return res.status(201).json({
      message: "Delivery agent created successfully",
      deliveryAgent: { id: agent._id, name: agent.name, email: agent.email, phone: agent.phone, address: agent.address, role: agent.role, isActive: agent.isActive }
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to create delivery agent", error: error.message });
  }
};

const updateDeliveryAgent = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid delivery-agent ID" });
    const agent = await User.findOne({ _id: req.params.id, role: "delivery" });
    if (!agent) return res.status(404).json({ message: "Delivery agent not found" });
    const { name, email, phone, address, isActive } = req.body;
    if (name !== undefined) agent.name = String(name).trim();
    if (email !== undefined) {
      const normalizedEmail = String(email).trim().toLowerCase();
      const duplicate = await User.findOne({ email: normalizedEmail, _id: { $ne: agent._id } });
      if (duplicate) return res.status(409).json({ message: "Email is already registered" });
      agent.email = normalizedEmail;
    }
    if (phone !== undefined) agent.phone = phone;
    if (address !== undefined) agent.address = address;
    if (isActive !== undefined) {
      if (typeof isActive !== "boolean") return res.status(400).json({ message: "isActive must be true or false" });
      agent.isActive = isActive;
    }
    await agent.save();
    return res.status(200).json({
      message: "Delivery agent updated successfully",
      deliveryAgent: { id: agent._id, name: agent.name, email: agent.email, phone: agent.phone, address: agent.address, role: agent.role, isActive: agent.isActive }
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to update delivery agent", error: error.message });
  }
};

const getAllOrders = async (req, res) => {
  try {
    const { status, search } = req.query;
    const filter = {};
    if (status) {
      const validStatuses = ["Placed", "Accepted", "Preparing", "Ready", "Picked Up", "Delivered", "Cancelled", "Rejected"];
      if (!validStatuses.includes(status)) return res.status(400).json({ message: "Invalid order status filter" });
      filter.status = status;
    }
    if (search) {
      if (isValidId(search)) filter._id = search;
      else {
        const matchingUsers = await User.find({
          $or: [
            { name: new RegExp(escapeRegex(String(search).trim()), "i") },
            { email: new RegExp(escapeRegex(String(search).trim()), "i") }
          ]
        }).select("_id");
        filter.customer = { $in: matchingUsers.map((u) => u._id) };
      }
    }
    const orders = await Order.find(filter)
      .populate("customer", "name email phone")
      .populate("restaurant", "name address")
      .populate("deliveryPartner", "name email phone")
      .populate("items.food", "name image")
      .sort({ createdAt: -1 });
    return res.status(200).json({ count: orders.length, orders });
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch orders", error: error.message });
  }
};

const getOrderDetails = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid order ID" });
    const order = await Order.findById(req.params.id)
      .populate("customer", "name email phone")
      .populate("restaurant", "name address")
      .populate("deliveryPartner", "name email phone")
      .populate("items.food", "name image");
    if (!order) return res.status(404).json({ message: "Order not found" });
    return res.status(200).json({ order });
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch order details", error: error.message });
  }
};

const getAllFoods = async (req, res) => {
  try {
    const foods = await Food.find().populate("restaurant", "name address").sort({ createdAt: -1 });
    return res.status(200).json({ count: foods.length, foods });
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch food items", error: error.message });
  }
};

const updateFoodAvailability = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid food ID" });
    const { isAvailable } = req.body;
    if (typeof isAvailable !== "boolean") return res.status(400).json({ message: "isAvailable must be true or false" });
    const food = await Food.findByIdAndUpdate(req.params.id, { $set: { isAvailable } }, { new: true, runValidators: true });
    if (!food) return res.status(404).json({ message: "Food item not found" });
    return res.status(200).json({ message: "Food availability updated successfully", food });
  } catch (error) {
    return res.status(500).json({ message: "Failed to update food availability", error: error.message });
  }
};

module.exports = {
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
};
