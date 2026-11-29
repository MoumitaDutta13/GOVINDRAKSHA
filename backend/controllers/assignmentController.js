
const mongoose = require("mongoose");

const Responder = require("../models/Responder");
const EmergencyIncident = require("../models/EmergencyIncident");
const IncidentAssignment = require("../models/IncidentAssignment");

// ADMIN: GET APPROVED AND AVAILABLE VOLUNTEERS
const getEligibleVolunteers = async (req, res) => {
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

    if (["resolved", "cancelled"].includes(incident.status)) {
      return res.status(409).json({
        success: false,
        message: "This incident is no longer accepting assignments."
      });
    }

    const volunteers = await Responder.find({
      verificationStatus: "approved",
      isVerified: true,
      isAvailable: true
    }).select(
      "fullName email phoneNumber responderType organizationName isVerified isAvailable"
    );

    return res.status(200).json({
      success: true,
      count: volunteers.length,
      volunteers
    });

  } catch (error) {
    console.error("Get eligible volunteers error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load available volunteers."
    });
  }
};


// ADMIN: ASSIGN VOLUNTEER TO INCIDENT
const assignVolunteer = async (req, res) => {
  try {
    const { incidentId } = req.params;
    const { responderId } = req.body;

    if (
      !mongoose.isValidObjectId(incidentId) ||
      !mongoose.isValidObjectId(responderId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid incident or volunteer ID."
      });
    }

    const incident = await EmergencyIncident.findById(incidentId);

    if (!incident) {
      return res.status(404).json({
        success: false,
        message: "Emergency incident not found."
      });
    }

    if (["resolved", "cancelled"].includes(incident.status)) {
      return res.status(409).json({
        success: false,
        message: "This incident is no longer accepting assignments."
      });
    }

    const responder = await Responder.findById(responderId);

    if (!responder) {
      return res.status(404).json({
        success: false,
        message: "Volunteer not found."
      });
    }

    if (
      responder.verificationStatus !== "approved" ||
      responder.isVerified !== true ||
      responder.isAvailable !== true
    ) {
      return res.status(409).json({
        success: false,
        message: "This volunteer is not approved, verified and available."
      });
    }

    // PREVENT DUPLICATE ASSIGNMENTS
    const existingAssignment = await IncidentAssignment.findOne({
      incident: incidentId,
      responder: responderId
    });

    if (existingAssignment) {
      return res.status(409).json({
        success: false,
        message: "This volunteer already has an assignment for this incident."
      });
    }

    // CREATE ASSIGNMENT
    const assignment = await IncidentAssignment.create({
      incident: incidentId,
      responder: responderId,
      status: "offered"
    });

    // Reserve the volunteer while the offer is pending
    responder.isAvailable = false;
    await responder.save();

    return res.status(201).json({
      success: true,
      message: "Volunteer assignment created successfully.",
      assignment
    });

  } catch (error) {
    console.error("Assign volunteer error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This volunteer has already been assigned to this incident."
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to assign volunteer."
    });
  }
};


// ADMIN: VIEW ASSIGNMENTS FOR AN INCIDENT
const getIncidentAssignments = async (req, res) => {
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

    const assignments = await IncidentAssignment.find({
      incident: incidentId
    })
      .populate(
        "responder",
        "fullName email phoneNumber responderType organizationName"
      )
      .sort({ offeredAt: -1 });

    return res.status(200).json({
      success: true,
      count: assignments.length,
      assignments
    });

  } catch (error) {
    console.error("Get incident assignments error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load incident assignments."
    });
  }
};


// VOLUNTEER: VIEW MY ASSIGNMENTS
const getMyAssignments = async (req, res) => {
  try {
    if (req.user.role !== "volunteer") {
      return res.status(403).json({
        success: false,
        message: "Volunteer access required."
      });
    }

    const responder = await Responder.findOne({
      user: req.user.id
    });

    if (!responder) {
      return res.status(404).json({
        success: false,
        message: "Volunteer profile not found."
      });
    }

    const assignments = await IncidentAssignment.find({
      responder: responder._id
    })
      .populate(
        "incident",
        "incidentNumber incidentType status startedAt"
      )
      .sort({ offeredAt: -1 });

    return res.status(200).json({
      success: true,
      count: assignments.length,
      assignments
    });

  } catch (error) {
    console.error("Get my assignments error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load your assignments."
    });
  }
};


// VOLUNTEER: ACCEPT OR DECLINE AN ASSIGNMENT
const respondToAssignment = async (req, res) => {
  try {
    if (req.user.role !== "volunteer") {
      return res.status(403).json({
        success: false,
        message: "Volunteer access required."
      });
    }

    const { assignmentId } = req.params;
    const { decision } = req.body;

    if (!mongoose.isValidObjectId(assignmentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid assignment ID."
      });
    }

    if (!["accept", "decline"].includes(decision)) {
      return res.status(400).json({
        success: false,
        message: "Decision must be accept or decline."
      });
    }

    const responder = await Responder.findOne({
      user: req.user.id
    });

    if (!responder) {
      return res.status(404).json({
        success: false,
        message: "Volunteer profile not found."
      });
    }

    const assignment = await IncidentAssignment.findOne({
      _id: assignmentId,
      responder: responder._id
    });

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: "Assignment not found."
      });
    }

    if (assignment.status !== "offered") {
      return res.status(409).json({
        success: false,
        message: "This assignment has already been answered."
      });
    }

    const incident = await EmergencyIncident.findById(
      assignment.incident
    );

    if (
      !incident ||
      ["resolved", "cancelled"].includes(incident.status)
    ) {
      assignment.status = "cancelled";
      await assignment.save();

      return res.status(409).json({
        success: false,
        message: "This incident is no longer accepting responses."
      });
    }

    if (decision === "accept") {
      assignment.status = "accepted";
      assignment.acceptedAt = new Date();

      await assignment.save();

      return res.status(200).json({
        success: true,
        message: "Incident assignment accepted successfully.",
        assignment
      });
    }

    assignment.status = "declined";
    await assignment.save();

    // Make the volunteer available again after declining
    if (
      responder.verificationStatus === "approved" &&
      responder.isVerified === true
    ) {
      responder.isAvailable = true;
      await responder.save();
    }

    return res.status(200).json({
      success: true,
      message: "Incident assignment declined successfully.",
      assignment
    });

  } catch (error) {
    console.error("Respond to assignment error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to respond to assignment."
    });
  }
};


module.exports = {
  getEligibleVolunteers,
  assignVolunteer,
  getIncidentAssignments,
  getMyAssignments,
  respondToAssignment
};
