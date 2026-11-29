
const crypto = require("crypto");

const User = require("../models/User");
const LocationSession = require("../models/LocationSession");
const EmergencyIncident = require("../models/EmergencyIncident");
const LocationShareGrant = require("../models/LocationShareGrant");
const IncidentAssignment = require("../models/IncidentAssignment");

const {
  generateLocationShareLinks
} = require("../services/locationShareService");


// CREATE AN EMERGENCY INCIDENT
const createEmergencyIncident = async (req, res) => {
  try {
    const user = await User.findOne({
      _id: req.user.id,
      role: "woman",
      isActive: true
    });

    if (!user) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to create this incident."
      });
    }

    const { sessionId } = req.params;

    const session = await LocationSession.findOne({
      _id: sessionId,
      user: user._id,
      isActive: true
    });

    if (!session) {
      return res.status(404).json({
        success: false,
        message: "An active location session is required."
      });
    }

    const existingIncident = await EmergencyIncident.findOne({
      user: user._id,
      locationSession: session._id,
      status: {
        $in: ["active", "acknowledged", "responding"]
      }
    });

    if (existingIncident) {
      return res.status(409).json({
        success: false,
        message: "An emergency incident is already active.",
        incidentNumber: existingIncident.incidentNumber
      });
    }

    const incidentNumber =
      `GOV-${Date.now()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

    const incident = await EmergencyIncident.create({
      incidentNumber,
      user: user._id,
      locationSession: session._id,
      incidentType: "sos",
      status: "active",
      initialLocation: {
        latitude: session.location.latitude,
        longitude: session.location.longitude,
        accuracy: session.location.accuracy
      },
      startedAt: new Date()
    });

    // Generate secure location links for emergency contacts
    let shareLinks = [];
    let shareLinkError = null;

    try {
      shareLinks = await generateLocationShareLinks(
        user,
        session
      );
    } catch (linkError) {
      console.error(
        "Emergency location link generation error:",
        linkError
      );

      shareLinkError =
        "Emergency incident created, but location links could not be generated.";
    }

    return res.status(201).json({
      success: true,
      message: "Emergency incident created successfully.",
      incident: {
        id: incident._id,
        incidentNumber: incident.incidentNumber,
        status: incident.status,
        startedAt: incident.startedAt,
        location: incident.initialLocation
      },
      shareLinks,
      shareLinkError
    });

  } catch (error) {
    console.error("Create emergency incident error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create emergency incident."
    });
  }
};


// CANCEL AN EMERGENCY INCIDENT
const cancelEmergencyIncident = async (req, res) => {
  try {
    const user = await User.findOne({
      _id: req.user.id,
      role: "woman",
      isActive: true
    });

    if (!user) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to cancel this incident."
      });
    }

    const incident = await EmergencyIncident.findOne({
      _id: req.params.incidentId,
      user: user._id
    });

    if (!incident) {
      return res.status(404).json({
        success: false,
        message: "Emergency incident not found."
      });
    }

    if (
      ["resolved", "cancelled"].includes(incident.status)
    ) {
      return res.status(409).json({
        success: false,
        message: "This incident has already been closed."
      });
    }

    const now = new Date();

    incident.status = "cancelled";
    incident.cancelledAt = now;

    await incident.save();

    // Stop the associated location session
    await LocationSession.updateOne(
      {
        _id: incident.locationSession,
        user: user._id,
        isActive: true
      },
      {
        $set: {
          isActive: false,
          endedAt: now
        }
      }
    );

    // Revoke temporary location-sharing links
    await LocationShareGrant.updateMany(
      {
        session: incident.locationSession,
        owner: user._id,
        revokedAt: null
      },
      {
        $set: {
          revokedAt: now
        }
      }
    );

    // Cancel outstanding responder assignments
    await IncidentAssignment.updateMany(
      {
        incident: incident._id,
        status: {
          $in: ["offered", "accepted", "responding"]
        }
      },
      {
        $set: {
          status: "cancelled"
        }
      }
    );

    return res.status(200).json({
      success: true,
      message: "Emergency incident cancelled. Location sharing has been stopped.",
      incident: {
        id: incident._id,
        incidentNumber: incident.incidentNumber,
        status: incident.status,
        cancelledAt: incident.cancelledAt
      }
    });

  } catch (error) {
    console.error("Cancel emergency incident error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to cancel emergency incident."
    });
  }
};


module.exports = {
  createEmergencyIncident,
  cancelEmergencyIncident
};
