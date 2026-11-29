
const mongoose = require("mongoose");

const emergencyIncidentSchema = new mongoose.Schema(
  {
    incidentNumber: {
      type: String,
      required: true,
      unique: true
    },

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },

    locationSession: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "LocationSession",
      required: true
    },

    incidentType: {
      type: String,
      enum: ["sos", "manual_emergency"],
      default: "sos"
    },

    status: {
      type: String,
      enum: [
        "active",
        "acknowledged",
        "responding",
        "resolved",
        "cancelled"
      ],
      default: "active",
      index: true
    },

    initialLocation: {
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

    acknowledgedAt: {
      type: Date,
      default: null
    },

    resolvedAt: {
      type: Date,
      default: null
    },

    cancelledAt: {
      type: Date,
      default: null
    },

    resolutionNote: {
      type: String,
      default: "",
      maxlength: 500
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model(
  "EmergencyIncident",
  emergencyIncidentSchema
);
