
const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema(
  {
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Restaurant",
      required: true
    },

    deliveryPartner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    items: [
      {
        food: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Food",
          required: true
        },
        name: { type: String, required: true },
        quantity: { type: Number, required: true, min: 1 },
        price: { type: Number, required: true, min: 0 }
      }
    ],

    totalAmount: {
      type: Number,
      required: true,
      min: 0
    },

    paymentMethod: {
      type: String,
      enum: ["COD"],
      default: "COD"
    },

    paymentStatus: {
      type: String,
      enum: ["Pending", "Paid"],
      default: "Pending"
    },

    status: {
      type: String,
      enum: [
        "Placed",
        "Accepted",
        "Preparing",
        "Ready",
        "Picked Up",
        "Delivered",
        "Cancelled",
        "Rejected"
      ],
      default: "Placed"
    },

    deliveryAddress: {
      type: String,
      required: true,
      trim: true
    },

    // Restaurant preparation estimate
    preparationTimeMinutes: {
      type: Number,
      min: 1,
      max: 180,
      default: null
    },

    estimatedReadyAt: {
      type: Date,
      default: null
    },

    // Order lifecycle timestamps
    acceptedAt: Date,
    rejectedAt: Date,
    preparingAt: Date,
    readyAt: Date,
    pickedUpAt: Date,
    deliveredAt: Date,

    // Customer feedback after delivery
    feedback: {
      rating: {
        type: Number,
        min: 1,
        max: 5
      },
      comment: {
        type: String,
        trim: true,
        maxlength: 1000
      },
      submittedAt: Date
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Order", orderSchema);
