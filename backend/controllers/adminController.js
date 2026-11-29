
const mongoose = require("mongoose");
const Responder = require("../models/Responder");
const EmergencyIncident = require("../models/EmergencyIncident");

// GET ALL VOLUNTEERS
const getAllVolunteers = async (req, res) => {
  try {
    const volunteers = await Responder.find({
      responderType: "volunteer"
    })
      .populate("user", "fullName email phoneNumber isActive")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: volunteers.length,
      volunteers
    });
  } catch (error) {
    console.error("Get all volunteers error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to retrieve volunteers."
    });
  }
};


// GET PENDING VOLUNTEERS
const getPendingVolunteers = async (req, res) => {
  try {
    const volunteers = await Responder.find({
      responderType: "volunteer",
      verificationStatus: "pending"
    })
      .populate("user", "fullName email phoneNumber isActive")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: volunteers.length,
      volunteers
    });
  } catch (error) {
    console.error("Get pending volunteers error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to retrieve volunteer applications."
    });
  }
};


// APPROVE VOLUNTEER
const approveVolunteer = async (req, res) => {
  try {
    const volunteer = await Responder.findOne({
      _id: req.params.responderId,
      responderType: "volunteer",
      verificationStatus: "pending"
    }).populate("user");

    if (!volunteer) {
      return res.status(404).json({
        success: false,
        message: "Pending volunteer application not found."
      });
    }

    if (
      !volunteer.user ||
      !volunteer.user.isActive ||
      volunteer.user.role !== "volunteer"
    ) {
      return res.status(409).json({
        success: false,
        message: "This volunteer account is unavailable."
      });
    }

    volunteer.verificationStatus = "approved";
    volunteer.isVerified = true;
    volunteer.isAvailable = false;
    volunteer.verifiedAt = new Date();

    await volunteer.save();

    return res.status(200).json({
      success: true,
      message: "Volunteer application approved successfully.",
      volunteer
    });
  } catch (error) {
    console.error("Approve volunteer error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to approve volunteer application."
    });
  }
};


// REJECT VOLUNTEER
const rejectVolunteer = async (req, res) => {
  try {
    const volunteer = await Responder.findOne({
      _id: req.params.responderId,
      responderType: "volunteer",
      verificationStatus: "pending"
    });

    if (!volunteer) {
      return res.status(404).json({
        success: false,
        message: "Pending volunteer application not found."
      });
    }

    volunteer.verificationStatus = "rejected";
    volunteer.isVerified = false;
    volunteer.isAvailable = false;
    volunteer.verifiedAt = null;

    await volunteer.save();

    return res.status(200).json({
      success: true,
      message: "Volunteer application rejected.",
      volunteer
    });
  } catch (error) {
    console.error("Reject volunteer error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to reject volunteer application."
    });
  }
};


// GET ALL EMERGENCY INCIDENTS WITH LOCATION
const getAllEmergencyIncidents = async (req, res) => {
  try {
    const incidents = await EmergencyIncident.find()
      .populate("user", "fullName email phoneNumber")
      .populate(
        "locationSession",
        "isActive location startedAt lastUpdated endedAt"
      )
      .sort({ startedAt: -1 });

    return res.status(200).json({
      success: true,
      count: incidents.length,
      incidents
    });
  } catch (error) {
    console.error("Get emergency incidents error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to retrieve emergency incidents."
    });
  }
};


// SHARED INCIDENT STATUS UPDATE
const changeIncidentStatus = async (
  req,
  res,
  expectedStatus,
  newStatus
) => {
  try {
    const { incidentId } = req.params;

    if (!mongoose.isValidObjectId(incidentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid incident ID."
      });
    }

    const incident = await EmergencyIncident.findById(incidentId);

    if (!incident) {
      return res.status(404).json({
        success: false,
        message: "Emergency incident not found."
      });
    }

    if (incident.status !== expectedStatus) {
      return res.status(409).json({
        success: false,
        message: `This incident cannot move to ${newStatus} from its current status: ${incident.status}.`
      });
    }

    incident.status = newStatus;

    if (newStatus === "acknowledged") {
      incident.acknowledgedAt = new Date();
    }

    if (newStatus === "resolved") {
      incident.resolvedAt = new Date();
      incident.resolutionNote =
        typeof req.body.resolutionNote === "string"
          ? req.body.resolutionNote.trim().slice(0, 1000)
          : "";
    }

    await incident.save();

    return res.status(200).json({
      success: true,
      message: `Incident status updated to ${newStatus}.`,
      incident
    });
  } catch (error) {
    console.error("Update incident status error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to update incident status."
    });
  }
};


// ACKNOWLEDGE INCIDENT: ACTIVE -> ACKNOWLEDGED
const acknowledgeIncident = async (req, res) => {
  return changeIncidentStatus(
    req,
    res,
    "active",
    "acknowledged"
  );
};


// MARK INCIDENT AS RESPONDING: ACKNOWLEDGED -> RESPONDING
const markIncidentResponding = async (req, res) => {
  return changeIncidentStatus(
    req,
    res,
    "acknowledged",
    "responding"
  );
};


// RESOLVE INCIDENT: RESPONDING -> RESOLVED
const resolveIncident = async (req, res) => {
  return changeIncidentStatus(
    req,
    res,
    "responding",
    "resolved"
  );
};


module.exports = {
  getAllVolunteers,
  getPendingVolunteers,
  approveVolunteer,
  rejectVolunteer,
  getAllEmergencyIncidents,
  acknowledgeIncident,
  markIncidentResponding,
  resolveIncident
};
