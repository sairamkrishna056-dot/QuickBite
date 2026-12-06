
const Order = require("../models/Order");

// 1. Get orders assigned to the logged-in delivery partner
const getAssignedOrders = async (req, res) => {
  try {
    const orders = await Order.find({
      deliveryPartner: req.user._id
    })
      .populate("customer", "name email phone")
      .populate("restaurant", "name address")
      .populate("items.food", "name image");

    res.status(200).json({
      count: orders.length,
      orders
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch assigned orders",
      error: error.message
    });
  }
};

// 2. Update delivery order status
const updateDeliveryStatus = async (req, res) => {
  try {
    const { status } = req.body;

    const allowedStatuses = ["Picked Up", "Delivered"];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: "Invalid delivery status"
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

    // Order must be Ready before pickup
    if (status === "Picked Up" && order.status !== "Ready") {
      return res.status(400).json({
        message: "Order must be Ready before pickup"
      });
    }

    // Order must be Picked Up before delivery
    if (status === "Delivered" && order.status !== "Picked Up") {
      return res.status(400).json({
        message: "Order must be Picked Up before delivery"
      });
    }

    order.status = status;
    await order.save();

    res.status(200).json({
      message: "Delivery status updated successfully",
      order
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to update delivery status",
      error: error.message
    });
  }
};

module.exports = {
  getAssignedOrders,
  updateDeliveryStatus
};
