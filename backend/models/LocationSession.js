
const mongoose = require("mongoose");

const locationSessionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },

    isActive: {
      type: Boolean,
      default: true
    },

    location: {
      latitude: {
        type: Number,
        required: true
      },
      longitude: {
        type: Number,
        required: true
      },
      accuracy: {
        type: Number,
        default: null
      }
    },

    startedAt: {
      type: Date,
      default: Date.now
    },

    lastUpdated: {
      type: Date,
      default: Date.now
    },

    endedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model(
  "LocationSession",
  locationSessionSchema
);
