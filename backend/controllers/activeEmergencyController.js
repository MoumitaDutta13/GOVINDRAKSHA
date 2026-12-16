const mongoose = require("mongoose");

const User = require("../models/User");
const EmergencyIncident = require("../models/EmergencyIncident");
const IncidentAssignment = require("../models/IncidentAssignment");
const LocationSession = require("../models/LocationSession");

// Return the logged-in woman's currently open emergency, if one exists.
// This allows the dashboard to recover safely after a browser refresh.
const getMyActiveIncident = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.user.id)) {
      return res.status(401).json({
        success: false,
        message: "Invalid user session. Please log in again."
      });
    }

    const user = await User.findOne({
      _id: req.user.id,
      role: "woman",
      isActive: true
    }).select("_id");

    if (!user) {
      return res.status(403).json({
        success: false,
        message: "Woman-user access required."
      });
    }

    const incident = await EmergencyIncident.findOne({
      user: user._id,
      status: {
        $in: ["active", "acknowledged", "responding"]
      }
    }).sort({ startedAt: -1 });

    if (!incident) {
      return res.status(200).json({
        success: true,
        incident: null,
        assignments: [],
        locationSession: null
      });
    }

    const [assignments, locationSession] = await Promise.all([
      IncidentAssignment.find({
        incident: incident._id
      })
        .populate(
          "responder",
          "fullName responderType organizationName"
        )
        .sort({
          acceptedAt: -1,
          offeredAt: -1
        }),

      LocationSession.findOne({
        _id: incident.locationSession,
        user: user._id
      }).select(
        "_id isActive location startedAt lastUpdated"
      )
    ]);

    return res.status(200).json({
      success: true,
      incident,
      assignments,
      locationSession
    });

  } catch (error) {
    console.error(
      "Get active emergency incident error:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Unable to check your active emergency status."
    });
  }
};

module.exports = {
  getMyActiveIncident
};