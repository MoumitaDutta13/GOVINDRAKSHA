
const mongoose = require("mongoose");

const safetyResourceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },

    category: {
      type: String,
      required: true,
      enum: [
        "hospital",
        "police_station",
        "public_help_centre",
        "community_support"
      ]
    },

    address: {
      type: String,
      required: true,
      trim: true
    },

    location: {
      latitude: {
        type: Number,
        required: true,
        min: -90,
        max: 90
      },
      longitude: {
        type: Number,
        required: true,
        min: -180,
        max: 180
      }
    },

    contactNumber: {
      type: String,
      trim: true,
      default: ""
    },

    operatingHours: {
      type: String,
      trim: true,
      default: ""
    },

    isActive: {
      type: Boolean,
      default: true
    },

    isVerified: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
);

safetyResourceSchema.index({
  isActive: 1,
  isVerified: 1,
  category: 1
});

module.exports = mongoose.model(
  "SafetyResource",
  safetyResourceSchema
);
