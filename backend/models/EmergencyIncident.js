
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

    // Volunteer who successfully accepts and takes responsibility
    // for this emergency incident.
    // Null means that no volunteer has claimed the incident yet.
    assignedResponder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Responder",
      default: null,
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

// Prevent one user from having multiple open emergency incidents.
// Historical resolved and cancelled incidents remain unrestricted.
emergencyIncidentSchema.index(
  { user: 1 },
  {
    unique: true,
    name: "one_open_incident_per_user",
    partialFilterExpression: {
      status: {
        $in: ["active", "acknowledged", "responding"]
      }
    }
  }
);

module.exports = mongoose.model(
  "EmergencyIncident",
  emergencyIncidentSchema
);
