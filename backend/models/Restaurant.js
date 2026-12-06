
const mongoose = require("mongoose");

const restaurantSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    description: {
      type: String
    },
    address: {
      type: String,
      required: true
    },
    image: {
      type: String,
      default: ""
    },
    cuisines: [{
      type: String
    }],
    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },
    isOpen: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Restaurant", restaurantSchema);
