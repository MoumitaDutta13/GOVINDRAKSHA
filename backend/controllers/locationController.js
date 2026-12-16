const LocationSession = require("../models/LocationSession");
const EmergencyIncident = require("../models/EmergencyIncident");

// Validate location coordinates.
const validateLocation = (latitude, longitude, accuracy) => {
  if (
    typeof latitude !== "number" ||
    typeof longitude !== "number" ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    return false;
  }

  if (
    accuracy !== undefined &&
    accuracy !== null &&
    (
      typeof accuracy !== "number" ||
      !Number.isFinite(accuracy) ||
      accuracy < 0
    )
  ) {
    return false;
  }

  return true;
};


// START LOCATION SESSION.
const startLocationSession = async (req, res) => {
  try {
    const { latitude, longitude, accuracy } = req.body;

    if (!validateLocation(latitude, longitude, accuracy)) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid location coordinates."
      });
    }

    // Never deactivate the location session attached to an open SOS.
    // This also protects an active emergency if the user has the dashboard
    // open in more than one browser tab or device.
    if (req.user.role === "woman") {
      const activeIncident = await EmergencyIncident.findOne({
        user: req.user.id,
        status: {
          $in: ["active", "acknowledged", "responding"]
        }
      }).select(
        "_id incidentNumber status locationSession"
      );

      if (activeIncident) {
        return res.status(409).json({
          success: false,
          message: "An emergency incident is already active. Your existing location session has been preserved.",
          incident: {
            id: activeIncident._id,
            incidentNumber: activeIncident.incidentNumber,
            status: activeIncident.status
          }
        });
      }
    }

    // End any previous active session belonging to this user
    // only when there is no open emergency incident using it.
    await LocationSession.updateMany(
      {
        user: req.user.id,
        isActive: true
      },
      {
        $set: {
          isActive: false,
          endedAt: new Date()
        }
      }
    );

    const session = await LocationSession.create({
      user: req.user.id,
      isActive: true,
      location: {
        latitude,
        longitude,
        accuracy: accuracy ?? null
      },
      startedAt: new Date(),
      lastUpdated: new Date()
    });

    return res.status(201).json({
      success: true,
      message: "Location session started successfully.",
      session
    });

  } catch (error) {
    console.error(
      "Start location session error:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Unable to start location session."
    });
  }
};


// UPDATE LOCATION.
const updateLocation = async (req, res) => {
  try {
    const { latitude, longitude, accuracy } = req.body;

    if (!validateLocation(latitude, longitude, accuracy)) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid location coordinates."
      });
    }

    const session = await LocationSession.findOne({
      _id: req.params.sessionId,
      user: req.user.id,
      isActive: true
    });

    if (!session) {
      return res.status(404).json({
        success: false,
        message: "Active location session not found."
      });
    }

    session.location = {
      latitude,
      longitude,
      accuracy: accuracy ?? null
    };

    session.lastUpdated = new Date();

    await session.save();

    return res.status(200).json({
      success: true,
      message: "Location updated successfully.",
      session
    });

  } catch (error) {
    console.error(
      "Update location error:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Unable to update location."
    });
  }
};


// STOP LOCATION SESSION.
const stopLocationSession = async (req, res) => {
  try {
    const session = await LocationSession.findOne({
      _id: req.params.sessionId,
      user: req.user.id,
      isActive: true
    });

    if (!session) {
      return res.status(404).json({
        success: false,
        message: "Active location session not found."
      });
    }

    // Prevent a direct session-stop request from silently disabling
    // the live location of an open emergency.
    // Emergency cancellation closes the incident and session together.
    if (req.user.role === "woman") {
      const linkedActiveIncident = await EmergencyIncident.findOne({
        user: req.user.id,
        locationSession: session._id,
        status: {
          $in: ["active", "acknowledged", "responding"]
        }
      }).select("_id incidentNumber");

      if (linkedActiveIncident) {
        return res.status(409).json({
          success: false,
          message: "This location session belongs to an active emergency. Cancel or resolve the emergency before stopping location sharing."
        });
      }
    }

    session.isActive = false;
    session.endedAt = new Date();

    await session.save();

    return res.status(200).json({
      success: true,
      message: "Location session stopped successfully."
    });

  } catch (error) {
    console.error(
      "Stop location session error:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Unable to stop location session."
    });
  }
};


module.exports = {
  startLocationSession,
  updateLocation,
  stopLocationSession
};