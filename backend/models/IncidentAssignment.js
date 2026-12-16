
const mongoose = require("mongoose");

const incidentAssignmentSchema = new mongoose.Schema(
  {
    incident: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "EmergencyIncident",
      required: true,
      index: true
    },

    responder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Responder",
      required: true,
      index: true
    },

    status: {
      type: String,
      enum: [
        "offered",
        "accepted",
        "declined",
        "responding",
        "completed",
        "cancelled"
      ],
      default: "offered"
    },

    cancellationReason: {
      type: String,
      default: "",
      maxlength: 500
    },

    offeredAt: {
      type: Date,
      default: Date.now
    },

    acceptedAt: {
      type: Date,
      default: null
    },

    completedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

// Prevent duplicate assignments for the same incident and responder.
incidentAssignmentSchema.index(
  { incident: 1, responder: 1 },
  { unique: true }
);

module.exports = mongoose.model(
  "IncidentAssignment",
  incidentAssignmentSchema
);
