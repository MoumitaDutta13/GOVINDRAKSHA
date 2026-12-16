
const mongoose = require("mongoose");

const Responder = require("../models/Responder");
const EmergencyIncident = require("../models/EmergencyIncident");
const IncidentAssignment = require("../models/IncidentAssignment");
const LocationSession = require("../models/LocationSession");
const LocationShareGrant = require("../models/LocationShareGrant");

const {
  rematchWaitingIncidentsForResponder
} = require("../services/volunteerMatchingService");

// ==========================================
// ADMIN: GET APPROVED AND AVAILABLE VOLUNTEERS
// ==========================================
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

    if (
      ["resolved", "cancelled"].includes(incident.status) ||
      incident.assignedResponder
    ) {
      return res.status(409).json({
        success: false,
        message: "This incident is no longer accepting assignments."
      });
    }

    const volunteers = await Responder.find({
      responderType: "volunteer",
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


// ==========================================
// ADMIN: CREATE AN OFFER FOR A VOLUNTEER
// ==========================================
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

    if (
      ["resolved", "cancelled"].includes(incident.status) ||
      incident.assignedResponder
    ) {
      return res.status(409).json({
        success: false,
        message: "Another volunteer is already assisting this incident or the incident is no longer active."
      });
    }

    const responder = await Responder.findOne({
      _id: responderId,
      responderType: "volunteer",
      verificationStatus: "approved",
      isVerified: true,
      isAvailable: true
    });

    if (!responder) {
      return res.status(409).json({
        success: false,
        message: "This volunteer is not approved, verified and available."
      });
    }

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

    const assignment = await IncidentAssignment.create({
      incident: incidentId,
      responder: responderId,
      status: "offered"
    });

    // Recheck the incident after creating the offer.
    // Another volunteer may have accepted while this offer was being created.
    const latestIncident = await EmergencyIncident.findOne({
      _id: incidentId,
      status: {
        $in: ["active", "acknowledged", "responding"]
      },
      assignedResponder: null
    });

    if (!latestIncident) {
      await IncidentAssignment.updateOne(
        {
          _id: assignment._id,
          status: "offered"
        },
        {
          $set: {
            status: "cancelled",
            cancellationReason:
              "Another volunteer is already assisting this incident or the incident is no longer active."
          }
        }
      );

      return res.status(409).json({
        success: false,
        message: "This incident is no longer accepting assignment offers."
      });
    }

    return res.status(201).json({
      success: true,
      message: "Volunteer assignment offer created. The volunteer will be reserved only after accepting.",
      assignment
    });

  } catch (error) {
    console.error("Assign volunteer error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This volunteer already has an assignment for this incident."
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to assign volunteer."
    });
  }
};


// ==========================================
// ADMIN: VIEW ACCEPTED ASSIGNMENTS FOR INCIDENT
// ==========================================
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

    // Admin should only see volunteers who actually accepted.
    // Offered, declined and cancelled assignments are intentionally hidden.
    const assignments = await IncidentAssignment.find({
      incident: incidentId,
      status: {
        $in: ["accepted", "responding", "completed"]
      }
    })
      .populate(
        "responder",
        "fullName email phoneNumber responderType organizationName"
      )
      .sort({ acceptedAt: -1, offeredAt: -1 });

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


// ==========================================
// VOLUNTEER: VIEW MY ASSIGNMENTS
// ==========================================
const getMyAssignments = async (req, res) => {
  try {
    if (req.user.role !== "volunteer") {
      return res.status(403).json({
        success: false,
        message: "Volunteer access required."
      });
    }

    const responder = await Responder.findOne({
      user: req.user.id,
      responderType: "volunteer"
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
      .populate({
        path: "incident",
        select: "incidentNumber incidentType status startedAt locationSession initialLocation assignedResponder",
        populate: {
          path: "locationSession",
          select: "location lastUpdated isActive"
        }
      })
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


// ==========================================
// VOLUNTEER: ACCEPT OR DECLINE AN ASSIGNMENT
// ==========================================
const respondToAssignment = async (req, res) => {
  let responderReserved = false;
  let responderId = null;
  let incidentClaimed = false;
  let incidentId = null;
  let previousIncidentStatus = null;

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
      user: req.user.id,
      responderType: "volunteer"
    });

    if (!responder) {
      return res.status(404).json({
        success: false,
        message: "Volunteer profile not found."
      });
    }

    responderId = responder._id;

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
        message:
          assignment.cancellationReason ||
          "This assignment has already been answered."
      });
    }

    incidentId = assignment.incident;

    const incident = await EmergencyIncident.findById(incidentId);

    if (
      !incident ||
      ["resolved", "cancelled"].includes(incident.status)
    ) {
      await IncidentAssignment.updateOne(
        {
          _id: assignment._id,
          responder: responder._id,
          status: "offered"
        },
        {
          $set: {
            status: "cancelled",
            cancellationReason: "This emergency incident is no longer active."
          }
        }
      );

      return res.status(409).json({
        success: false,
        message: "This incident is no longer accepting responses."
      });
    }

    previousIncidentStatus = incident.status;

    // DECLINE: close only this volunteer's offer.
    if (decision === "decline") {
      const declinedAssignment =
        await IncidentAssignment.findOneAndUpdate(
          {
            _id: assignment._id,
            responder: responder._id,
            status: "offered"
          },
          {
            $set: {
              status: "declined",
              cancellationReason: ""
            }
          },
          {
            new: true
          }
        );

      if (!declinedAssignment) {
        return res.status(409).json({
          success: false,
          message: "This assignment has already been answered."
        });
      }

      return res.status(200).json({
        success: true,
        message: "Incident assignment declined successfully.",
        assignment: declinedAssignment
      });
    }

    // Reserve the volunteer first.
    const reservedResponder = await Responder.findOneAndUpdate(
      {
        _id: responder._id,
        isAvailable: true,
        isVerified: true,
        verificationStatus: "approved"
      },
      {
        $set: {
          isAvailable: false
        }
      },
      {
        new: true
      }
    );

    if (!reservedResponder) {
      return res.status(409).json({
        success: false,
        message: "You are currently unavailable or already assigned. Go online before accepting a new emergency."
      });
    }

    responderReserved = true;

    // Check for legacy accepted assignments for this incident.
    const existingAcceptedAssignment = await IncidentAssignment.exists({
      incident: incidentId,
      status: {
        $in: ["accepted", "responding"]
      }
    });

    if (existingAcceptedAssignment) {
      await IncidentAssignment.updateOne(
        {
          _id: assignment._id,
          responder: responder._id,
          status: "offered"
        },
        {
          $set: {
            status: "cancelled",
            cancellationReason: "Another volunteer is already assisting this incident."
          }
        }
      );

      await Responder.updateOne(
        {
          _id: responder._id,
          isAvailable: false
        },
        {
          $set: {
            isAvailable: true
          }
        }
      );

      responderReserved = false;

      return res.status(409).json({
        success: false,
        message: "Another volunteer is already assisting this incident. This request is no longer available."
      });
    }

    // ATOMIC INCIDENT-LEVEL CLAIM.
    // Only one volunteer can claim an incident.
    // The incident status changes to responding at the same time.
    const claimedIncident = await EmergencyIncident.findOneAndUpdate(
      {
        _id: incidentId,
        status: {
          $in: ["active", "acknowledged", "responding"]
        },
        assignedResponder: null
      },
      {
        $set: {
          assignedResponder: responder._id,
          status: "responding"
        }
      },
      {
        new: true,
        runValidators: true
      }
    );

    if (!claimedIncident) {
      await IncidentAssignment.updateOne(
        {
          _id: assignment._id,
          responder: responder._id,
          status: "offered"
        },
        {
          $set: {
            status: "cancelled",
            cancellationReason: "Another volunteer is already assisting this incident."
          }
        }
      );

      await Responder.updateOne(
        {
          _id: responder._id,
          isAvailable: false
        },
        {
          $set: {
            isAvailable: true
          }
        }
      );

      responderReserved = false;

      return res.status(409).json({
        success: false,
        message: "Another volunteer has already accepted this incident. You cannot accept it now."
      });
    }

    incidentClaimed = true;

    // Change the winning offer to accepted.
    const acceptedAssignment =
      await IncidentAssignment.findOneAndUpdate(
        {
          _id: assignment._id,
          responder: responder._id,
          status: "offered"
        },
        {
          $set: {
            status: "accepted",
            acceptedAt: new Date(),
            cancellationReason: ""
          }
        },
        {
          new: true
        }
      );

    if (!acceptedAssignment) {
      // Roll back the incident claim and status if the assignment
      // could not be changed to accepted.
      await EmergencyIncident.updateOne(
        {
          _id: incidentId,
          assignedResponder: responder._id
        },
        {
          $set: {
            assignedResponder: null,
            status: previousIncidentStatus || "active"
          }
        }
      );

      incidentClaimed = false;

      await Responder.updateOne(
        {
          _id: responder._id,
          isAvailable: false
        },
        {
          $set: {
            isAvailable: true
          }
        }
      );

      responderReserved = false;

      return res.status(409).json({
        success: false,
        message: "This assignment has already been answered. Please refresh your dashboard."
      });
    }

    // Cancel every other volunteer's offer for this incident.
    await IncidentAssignment.updateMany(
      {
        incident: incidentId,
        _id: {
          $ne: acceptedAssignment._id
        },
        status: "offered"
      },
      {
        $set: {
          status: "cancelled",
          cancellationReason: "Another volunteer is already assisting this incident."
        }
      }
    );

    // Cancel this volunteer's other outstanding offers.
    await IncidentAssignment.updateMany(
      {
        responder: responder._id,
        _id: {
          $ne: acceptedAssignment._id
        },
        status: "offered"
      },
      {
        $set: {
          status: "cancelled",
          cancellationReason: "This request was closed because you accepted another emergency."
        }
      }
    );

    return res.status(200).json({
      success: true,
      message: "Incident assignment accepted successfully. The incident is now marked as responding. You are reserved for this emergency, and other volunteers can no longer accept it.",
      assignment: acceptedAssignment,
      incident: {
        id: claimedIncident._id,
        status: claimedIncident.status,
        assignedResponder: claimedIncident.assignedResponder
      }
    });

  } catch (error) {
    console.error("Respond to assignment error:", error);

    // Release the incident claim if this request failed before
    // an accepted assignment was committed.
    if (incidentClaimed && incidentId && responderId) {
      try {
        const hasAcceptedAssignment = await IncidentAssignment.exists({
          incident: incidentId,
          responder: responderId,
          status: {
            $in: ["accepted", "responding"]
          }
        });

        if (!hasAcceptedAssignment) {
          await EmergencyIncident.updateOne(
            {
              _id: incidentId,
              assignedResponder: responderId
            },
            {
              $set: {
                assignedResponder: null,
                status: previousIncidentStatus || "active"
              }
            }
          );
        }
      } catch (releaseError) {
        console.error(
          "Unable to release incident claim:",
          releaseError
        );
      }
    }

    if (responderReserved && responderId) {
      try {
        const hasAcceptedAssignment = await IncidentAssignment.exists({
          responder: responderId,
          status: {
            $in: ["accepted", "responding"]
          }
        });

        if (!hasAcceptedAssignment) {
          await Responder.updateOne(
            {
              _id: responderId,
              isAvailable: false
            },
            {
              $set: {
                isAvailable: true
              }
            }
          );
        }
      } catch (releaseError) {
        console.error(
          "Unable to release volunteer after assignment error:",
          releaseError
        );
      }
    }

    return res.status(500).json({
      success: false,
      message: "Unable to respond to assignment. Please refresh your dashboard."
    });
  }
};


// ==========================================
// CLEAN UP ALL ASSIGNMENTS FOR A RESOLVED INCIDENT
// ==========================================
const cleanupResolvedIncident = async incident => {
  const now = new Date();

  const activeAssignments = await IncidentAssignment.find({
    incident: incident._id,
    status: {
      $in: ["accepted", "responding"]
    }
  }).select("responder");

  const responderIdsToRelease = [
    ...new Set(
      activeAssignments
        .map(item => item.responder?.toString())
        .filter(Boolean)
    )
  ];

  // Cancel all pending offers.
  await IncidentAssignment.updateMany(
    {
      incident: incident._id,
      status: "offered"
    },
    {
      $set: {
        status: "cancelled",
        cancellationReason: "This emergency incident has been resolved."
      }
    }
  );

  // Complete accepted/responding assignments.
  await IncidentAssignment.updateMany(
    {
      incident: incident._id,
      status: {
        $in: ["accepted", "responding"]
      }
    },
    {
      $set: {
        status: "completed",
        completedAt: now
      }
    }
  );

  // Release the incident claim after resolution.
  await EmergencyIncident.updateOne(
    {
      _id: incident._id
    },
    {
      $set: {
        assignedResponder: null
      }
    }
  );

  // Stop live location sharing.
  if (incident.locationSession) {
    await LocationSession.updateOne(
      {
        _id: incident.locationSession
      },
      {
        $set: {
          isActive: false,
          endedAt: now
        }
      }
    );

    await LocationShareGrant.updateMany(
      {
        session: incident.locationSession,
        revokedAt: null
      },
      {
        $set: {
          revokedAt: now
        }
      }
    );
  }

  // Release volunteers only when they have no other active assignment.
  for (const responderId of responderIdsToRelease) {
    try {
      const hasAnotherActiveAssignment =
        await IncidentAssignment.exists({
          responder: responderId,
          status: {
            $in: ["accepted", "responding"]
          }
        });

      if (hasAnotherActiveAssignment) {
        continue;
      }

      const releasedResponder =
        await Responder.findOneAndUpdate(
          {
            _id: responderId,
            responderType: "volunteer",
            verificationStatus: "approved",
            isVerified: true
          },
          {
            $set: {
              isAvailable: true
            }
          },
          {
            new: true
          }
        );

      if (releasedResponder) {
        try {
          const rematchResult =
            await rematchWaitingIncidentsForResponder(responderId);

          console.log(
            `Volunteer ${responderId} rematching result:`,
            rematchResult
          );
        } catch (rematchError) {
          console.error(
            "Volunteer rematching after completion failed:",
            rematchError
          );
        }
      }
    } catch (responderError) {
      console.error(
        `Unable to release/rematch volunteer ${responderId}:`,
        responderError
      );
    }
  }
};


// ==========================================
// VOLUNTEER: COMPLETE AN ASSIGNMENT
// ==========================================
const completeAssignment = async (req, res) => {
  try {
    if (req.user.role !== "volunteer") {
      return res.status(403).json({
        success: false,
        message: "Volunteer access required."
      });
    }

    const { assignmentId } = req.params;

    if (!mongoose.isValidObjectId(assignmentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid assignment ID."
      });
    }

    const responder = await Responder.findOne({
      user: req.user.id,
      responderType: "volunteer"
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

    const incident = await EmergencyIncident.findById(
      assignment.incident
    );

    if (!incident) {
      return res.status(404).json({
        success: false,
        message: "The emergency incident linked to this assignment was not found."
      });
    }

    if (incident.status === "cancelled") {
      return res.status(409).json({
        success: false,
        message: "This incident has already been cancelled."
      });
    }

    if (
      assignment.status === "completed" &&
      incident.status === "resolved"
    ) {
      return res.status(200).json({
        success: true,
        message: "This assignment is already completed and the incident is resolved.",
        incident: {
          id: incident._id,
          incidentNumber: incident.incidentNumber,
          status: incident.status,
          resolvedAt: incident.resolvedAt
        },
        assignment
      });
    }

    if (!["accepted", "responding"].includes(assignment.status)) {
      return res.status(409).json({
        success: false,
        message: "Only an accepted or responding assignment can be completed."
      });
    }

    if (incident.status === "resolved") {
      await cleanupResolvedIncident(incident);

      const synchronizedAssignment = await IncidentAssignment.findById(
        assignment._id
      );

      return res.status(200).json({
        success: true,
        message: "The incident was already resolved. Your assignment status has now been updated.",
        incident: {
          id: incident._id,
          incidentNumber: incident.incidentNumber,
          status: incident.status,
          resolvedAt: incident.resolvedAt
        },
        assignment: synchronizedAssignment
      });
    }

    // Atomically resolve the incident.
    const now = new Date();

    const resolvedIncident =
      await EmergencyIncident.findOneAndUpdate(
        {
          _id: incident._id,
          status: {
            $in: ["active", "acknowledged", "responding"]
          },
          assignedResponder: responder._id
        },
        {
          $set: {
            status: "resolved",
            resolvedAt: now,
            resolutionNote: "Completed by volunteer"
          }
        },
        {
          new: true,
          runValidators: true
        }
      );

    if (!resolvedIncident) {
      const latestIncident = await EmergencyIncident.findById(
        incident._id
      );

      if (latestIncident?.status === "resolved") {
        await cleanupResolvedIncident(latestIncident);

        const synchronizedAssignment = await IncidentAssignment.findById(
          assignment._id
        );

        return res.status(200).json({
          success: true,
          message: "The incident was already resolved. Your assignment status has now been updated.",
          incident: {
            id: latestIncident._id,
            incidentNumber: latestIncident.incidentNumber,
            status: latestIncident.status,
            resolvedAt: latestIncident.resolvedAt
          },
          assignment: synchronizedAssignment
        });
      }

      return res.status(409).json({
        success: false,
        message: "The incident status has changed. Please refresh your dashboard."
      });
    }

    await cleanupResolvedIncident(resolvedIncident);

    const updatedAssignment = await IncidentAssignment.findById(
      assignment._id
    );

    return res.status(200).json({
      success: true,
      message: "Assignment completed successfully. The incident has been resolved.",
      incident: {
        id: resolvedIncident._id,
        incidentNumber: resolvedIncident.incidentNumber,
        status: resolvedIncident.status,
        resolvedAt: resolvedIncident.resolvedAt
      },
      assignment: updatedAssignment
    });

  } catch (error) {
    console.error("Complete assignment error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to complete this assignment."
    });
  }
};


module.exports = {
  getEligibleVolunteers,
  assignVolunteer,
  getIncidentAssignments,
  getMyAssignments,
  respondToAssignment,
  completeAssignment
};
