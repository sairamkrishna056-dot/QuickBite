
const Order = require("../models/Order");
const Food = require("../models/Food");
const Restaurant = require("../models/Restaurant");

// 1. Customer places an order
const placeOrder = async (req, res) => {
  try {
    const { restaurant: restaurantId, items, deliveryAddress } = req.body;

    if (!restaurantId || !Array.isArray(items) || !items.length || !deliveryAddress) {
      return res.status(400).json({
        message: "Restaurant, items and delivery address are required"
      });
    }

    const restaurant = await Restaurant.findById(restaurantId);

    if (!restaurant || !restaurant.isOpen) {
      return res.status(404).json({
        message: "Restaurant not found or currently closed"
      });
    }

    let totalAmount = 0;
    const orderItems = [];

    for (const item of items) {
      if (!item.food || !Number.isInteger(item.quantity) || item.quantity < 1) {
        return res.status(400).json({
          message: "Each item needs a valid food ID and positive quantity"
        });
      }

      const food = await Food.findOne({
        _id: item.food,
        restaurant: restaurantId,
        isAvailable: true
      });

      if (!food) {
        return res.status(400).json({
          message: "A food item is unavailable or does not belong to this restaurant"
        });
      }

      totalAmount += food.price * item.quantity;

      orderItems.push({
        food: food._id,
        name: food.name,
        quantity: item.quantity,
        price: food.price
      });
    }

    const order = await Order.create({
      customer: req.user._id,
      restaurant: restaurantId,
      items: orderItems,
      totalAmount,
      paymentMethod: "COD",
      deliveryAddress
    });

    return res.status(201).json({
      message: "Order placed successfully",
      order
    });
  } catch (error) {
    console.error("Place Order Error:", error);
    return res.status(500).json({
      message: "Failed to place order",
      error: error.message
    });
  }
};

// 2. Customer views their order history
const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({
      customer: req.user._id
    })
      .populate("restaurant", "name address")
      .populate("deliveryPartner", "name phone")
      .populate("items.food", "name image")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      count: orders.length,
      orders
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to fetch orders",
      error: error.message
    });
  }
};

// 3. Get a single order
const getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate("customer", "name email phone")
      .populate({
        path: "restaurant",
        select: "name address owner"
      })
      .populate("deliveryPartner", "name phone")
      .populate("items.food", "name image");

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    const isCustomer =
      order.customer?._id.toString() === req.user._id.toString();

    const isRestaurantOwner =
      order.restaurant?.owner?.toString() === req.user._id.toString();

    const isAssignedPartner =
      order.deliveryPartner?._id.toString() === req.user._id.toString();

    if (!isCustomer && !isRestaurantOwner && !isAssignedPartner) {
      return res.status(403).json({ message: "Access denied" });
    }

    return res.status(200).json({ order });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to fetch order",
      error: error.message
    });
  }
};

// 4. Customer cancels an order
const cancelOrder = async (req, res) => {
  try {
    const order = await Order.findOne({
      _id: req.params.id,
      customer: req.user._id
    });

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    if (!["Placed", "Accepted"].includes(order.status)) {
      return res.status(400).json({
        message: "This order can no longer be cancelled"
      });
    }

    order.status = "Cancelled";
    await order.save();

    return res.status(200).json({
      message: "Order cancelled successfully",
      order
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to cancel order",
      error: error.message
    });
  }
};

// 5. Restaurant owner views incoming orders
const getRestaurantOrders = async (req, res) => {
  try {
    const restaurants = await Restaurant.find({
      owner: req.user._id
    }).select("_id");

    const restaurantIds = restaurants.map(r => r._id);

    const orders = await Order.find({
      restaurant: { $in: restaurantIds }
    })
      .populate("customer", "name phone")
      .populate("items.food", "name image")
      .populate("deliveryPartner", "name phone")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      count: orders.length,
      orders
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to fetch restaurant orders",
      error: error.message
    });
  }
};

// 6. Restaurant owner accepts, rejects or updates an order
const updateRestaurantOrderStatus = async (req, res) => {
  try {
    const { status, preparationTimeMinutes } = req.body;

    const allowedStatuses = [
      "Accepted",
      "Rejected",
      "Preparing",
      "Ready"
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: "Invalid order status"
      });
    }

    if (
      status === "Preparing" &&
      (!Number.isInteger(preparationTimeMinutes) ||
        preparationTimeMinutes < 1 ||
        preparationTimeMinutes > 180)
    ) {
      return res.status(400).json({
        message: "Provide preparationTimeMinutes between 1 and 180"
      });
    }

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    const restaurant = await Restaurant.findOne({
      _id: order.restaurant,
      owner: req.user._id
    });

    if (!restaurant) {
      return res.status(403).json({
        message: "You cannot update this order"
      });
    }

    const validTransitions = {
      Placed: ["Accepted", "Rejected"],
      Accepted: ["Preparing"],
      Preparing: ["Ready"]
    };

    if (!validTransitions[order.status]?.includes(status)) {
      return res.status(400).json({
        message: `Cannot change status from ${order.status} to ${status}`
      });
    }

    order.status = status;

    if (status === "Accepted") {
      order.acceptedAt = new Date();
    }

    if (status === "Rejected") {
      order.rejectedAt = new Date();
    }

    if (status === "Preparing") {
      order.preparationTimeMinutes = preparationTimeMinutes;
      order.preparingAt = new Date();
      order.estimatedReadyAt = new Date(
        Date.now() + preparationTimeMinutes * 60 * 1000
      );
    }

    if (status === "Ready") {
      order.readyAt = new Date();
    }

    await order.save();

    return res.status(200).json({
      message: `Order status updated to ${status}`,
      order
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to update order status",
      error: error.message
    });
  }
};

// 7. Delivery agent views available orders
const getAvailableDeliveryOrders = async (req, res) => {
  try {
    const orders = await Order.find({
      status: "Ready",
      deliveryPartner: null
    })
      .populate("restaurant", "name address")
      .populate("customer", "name")
      .sort({ readyAt: 1 });

    return res.status(200).json({
      count: orders.length,
      orders
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to fetch available delivery orders",
      error: error.message
    });
  }
};

// 8. Delivery agent views assigned orders
const getMyDeliveryOrders = async (req, res) => {
  try {
    const orders = await Order.find({
      deliveryPartner: req.user._id
    })
      .populate("restaurant", "name address")
      .populate("customer", "name phone")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      count: orders.length,
      orders
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to fetch delivery orders",
      error: error.message
    });
  }
};

// 9. Delivery agent accepts an available order
const acceptDeliveryOrder = async (req, res) => {
  try {
    const order = await Order.findOneAndUpdate(
      {
        _id: req.params.id,
        status: "Ready",
        deliveryPartner: null
      },
      {
        $set: {
          deliveryPartner: req.user._id
        }
      },
      {
        returnDocument: "after"
      }
    );

    if (!order) {
      return res.status(400).json({
        message: "Order is unavailable or has already been assigned"
      });
    }

    return res.status(200).json({
      message: "Delivery order accepted successfully",
      order
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to accept delivery order",
      error: error.message
    });
  }
};

// 10. Delivery agent updates pickup and delivery status
const updateDeliveryStatus = async (req, res) => {
  try {
    const { status } = req.body;

    if (!["Picked Up", "Delivered"].includes(status)) {
      return res.status(400).json({
        message: "Status must be Picked Up or Delivered"
      });
    }

    const order = await Order.findOne({
      _id: req.params.id,
      deliveryPartner: req.user._id
    });

    if (!order) {
      return res.status(404).json({
        message: "Assigned order not found"
      });
    }

    const validTransitions = {
      Ready: ["Picked Up"],
      "Picked Up": ["Delivered"]
    };

    if (!validTransitions[order.status]?.includes(status)) {
      return res.status(400).json({
        message: `Cannot change status from ${order.status} to ${status}`
      });
    }

    order.status = status;

    if (status === "Picked Up") {
      order.pickedUpAt = new Date();
    }

    if (status === "Delivered") {
      order.deliveredAt = new Date();
    }

    await order.save();

    return res.status(200).json({
      message: `Order marked as ${status}`,
      order
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to update delivery status",
      error: error.message
    });
  }
};

// 11. Customer submits rating and review
const submitOrderFeedback = async (req, res) => {
  try {
    const { rating, comment } = req.body;

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({
        message: "Rating must be an integer between 1 and 5"
      });
    }

    if (comment !== undefined && typeof comment !== "string") {
      return res.status(400).json({
        message: "Comment must be text"
      });
    }

    if (comment && comment.length > 1000) {
      return res.status(400).json({
        message: "Comment cannot exceed 1000 characters"
      });
    }

    const order = await Order.findOne({
      _id: req.params.id,
      customer: req.user._id
    });

    if (!order) {
      return res.status(404).json({
        message: "Order not found"
      });
    }

    if (order.status !== "Delivered") {
      return res.status(400).json({
        message: "You can review an order only after it is delivered"
      });
    }

    if (order.feedback?.submittedAt) {
      return res.status(400).json({
        message: "Feedback has already been submitted for this order"
      });
    }

    order.feedback = {
      rating,
      comment: comment || "",
      submittedAt: new Date()
    };

    await order.save();

    return res.status(201).json({
      message: "Feedback submitted successfully",
      feedback: order.feedback
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to submit feedback",
      error: error.message
    });
  }
};

// Export all 11 controller functions
module.exports = {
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
};
