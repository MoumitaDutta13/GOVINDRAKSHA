
const crypto = require("crypto");
const mongoose = require("mongoose");

const User = require("../models/User");
const Responder = require("../models/Responder");
const LocationSession = require("../models/LocationSession");
const EmergencyIncident = require("../models/EmergencyIncident");
const LocationShareGrant = require("../models/LocationShareGrant");
const IncidentAssignment = require("../models/IncidentAssignment");

const {
  generateLocationShareLinks
} = require("../services/locationShareService");

const {
  notifyEmergencyContacts,
  notifyVolunteers
} = require("../services/notificationService");

const {
  rematchWaitingIncidentsForResponder
} = require("../services/volunteerMatchingService");


// ==========================================
// MATCHING CONFIGURATION
// ==========================================
const SEARCH_RADIUS_KM = 10;
const MAX_VOLUNTEER_OFFERS = 3;
const LOCATION_FRESHNESS_MINUTES = 2;


// ==========================================
// CALCULATE DISTANCE BETWEEN TWO COORDINATES
// ==========================================
const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const toRadians = degrees => degrees * (Math.PI / 180);
  const earthRadius = 6371;

  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) ** 2;

  const c = 2 * Math.atan2(
    Math.sqrt(a),
    Math.sqrt(1 - a)
  );

  return earthRadius * c;
};


// ==========================================
// FIND NEARBY VOLUNTEERS AND CREATE OFFERS
// Creating an offer does NOT reserve the volunteer.
// The volunteer is reserved only after accepting.
// ==========================================
const assignNearbyVolunteers = async incident => {
  try {
    const now = new Date();

    const freshnessCutoff = new Date(
      now.getTime() -
        LOCATION_FRESHNESS_MINUTES * 60 * 1000
    );

    const responders = await Responder.find({
      responderType: "volunteer",
      verificationStatus: "approved",
      isVerified: true,
      isAvailable: true,

      "location.latitude": {
        $ne: null,
        $exists: true
      },

      "location.longitude": {
        $ne: null,
        $exists: true
      },

      locationUpdatedAt: {
        $gte: freshnessCutoff
      }
    }).select(
      "_id fullName phoneNumber location locationUpdatedAt"
    );

    const nearbyResponders = responders
      .map(responder => {
        const distance = calculateDistance(
          incident.initialLocation.latitude,
          incident.initialLocation.longitude,
          responder.location.latitude,
          responder.location.longitude
        );

        return {
          responder,
          distance
        };
      })
      .filter(item => item.distance <= SEARCH_RADIUS_KM)
      .sort((a, b) => a.distance - b.distance)
      .slice(0, MAX_VOLUNTEER_OFFERS);

    const createdAssignments = [];

    for (const item of nearbyResponders) {
      const responder = item.responder;

      try {
        const stillEligible = await Responder.findOne({
          _id: responder._id,
          responderType: "volunteer",
          isAvailable: true,
          isVerified: true,
          verificationStatus: "approved",
          locationUpdatedAt: {
            $gte: freshnessCutoff
          }
        }).select("_id");

        if (!stillEligible) {
          continue;
        }

        const assignment = await IncidentAssignment.create({
          incident: incident._id,
          responder: responder._id,
          status: "offered"
        });

        createdAssignments.push({
          assignmentId: assignment._id,
          responderId: responder._id,
          distanceKm: Number(item.distance.toFixed(2))
        });

      } catch (assignmentError) {
        if (assignmentError.code !== 11000) {
          console.error(
            "Assignment creation error:",
            assignmentError
          );
        }
      }
    }

    return {
      success: true,
      count: createdAssignments.length,
      assignments: createdAssignments
    };

  } catch (error) {
    console.error(
      "Nearby volunteer matching error:",
      error
    );

    return {
      success: false,
      count: 0,
      assignments: []
    };
  }
};


// ==========================================
// CREATE AN EMERGENCY INCIDENT
// ==========================================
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

    if (!mongoose.isValidObjectId(sessionId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid location session ID."
      });
    }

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

    // STEP 1: CREATE SECURE LOCATION-SHARING LINKS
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

    // STEP 2: CREATE NEARBY VOLUNTEER OFFERS
    const matchingResult = await assignNearbyVolunteers(
      incident
    );

    // STEP 3: NOTIFY EMERGENCY CONTACTS
    let contactNotifications = [];

    try {
      contactNotifications = await notifyEmergencyContacts({
        shareLinks,
        incidentNumber,
        userName: user.fullName
      });

    } catch (notificationError) {
      console.error(
        "Emergency contact notification error:",
        notificationError
      );
    }

    // STEP 4: FETCH VOLUNTEERS WHO RECEIVED OFFERS
    let volunteerNotifications = [];

    try {
      const responderIds = matchingResult.assignments.map(
        assignment => assignment.responderId
      );

      const offeredResponders = responderIds.length
        ? await Responder.find({
            _id: {
              $in: responderIds
            }
          }).select("_id fullName phoneNumber")
        : [];

      // STEP 5: NOTIFY THOSE VOLUNTEERS
      volunteerNotifications = await notifyVolunteers({
        responders: offeredResponders,
        incidentNumber,
        latitude: incident.initialLocation.latitude,
        longitude: incident.initialLocation.longitude
      });

    } catch (volunteerNotificationError) {
      console.error(
        "Volunteer notification error:",
        volunteerNotificationError
      );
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

      volunteerMatching: {
        success: matchingResult.success,
        assignmentsCreated: matchingResult.count,
        searchRadiusKm: SEARCH_RADIUS_KM,

        message: matchingResult.count > 0
          ? "Nearby volunteer assignment offers have been created. Volunteers will be reserved only after accepting."
          : "No eligible nearby volunteers were found. Admin coordination is required."
      },

      notifications: {
        emergencyContacts: contactNotifications,
        volunteers: volunteerNotifications
      },

      shareLinks,
      shareLinkError
    });

  } catch (error) {
    console.error(
      "Create emergency incident error:",
      error
    );

    // Handle duplicate active incident requests.
    // This is triggered by the database-level unique index.
    if (
      error.code === 11000 &&
      (
        error.keyPattern?.user ||
        error.message?.includes("one_open_incident_per_user")
      )
    ) {
      return res.status(409).json({
        success: false,
        message: "An emergency incident is already active."
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to create emergency incident."
    });
  }
};


// ==========================================
// WOMAN: GET THE LATEST STATUS OF HER INCIDENT
// ==========================================
const getMyIncidentStatus = async (req, res) => {
  try {
    const { incidentId } = req.params;

    if (!mongoose.isValidObjectId(incidentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid incident ID."
      });
    }

    const incident = await EmergencyIncident.findOne({
      _id: incidentId,
      user: req.user.id
    });

    if (!incident) {
      return res.status(404).json({
        success: false,
        message: "Emergency incident not found."
      });
    }

    const assignments = await IncidentAssignment.find({
      incident: incident._id
    })
      .populate(
        "responder",
        "fullName responderType organizationName"
      )
      .sort({
        acceptedAt: -1,
        offeredAt: -1
      });

    return res.status(200).json({
      success: true,
      incident,
      assignments
    });

  } catch (error) {
    console.error(
      "Get woman incident status error:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Unable to fetch emergency incident status."
    });
  }
};


// ==========================================
// WOMAN: GET HER COMPLETE EMERGENCY ALERT HISTORY
// ==========================================
const getMyIncidentHistory = async (req, res) => {
  try {
    const user = await User.findOne({
      _id: req.user.id,
      role: "woman",
      isActive: true
    }).select("_id");

    if (!user) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to view this history."
      });
    }

    const incidents = await EmergencyIncident.find({
      user: user._id
    })
      .select(
        "incidentNumber incidentType status initialLocation startedAt acknowledgedAt resolvedAt cancelledAt resolutionNote createdAt updatedAt"
      )
      .sort({
        startedAt: -1,
        createdAt: -1
      })
      .lean();

    return res.status(200).json({
      success: true,
      count: incidents.length,
      incidents
    });

  } catch (error) {
    console.error(
      "Get emergency incident history error:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Unable to fetch emergency alert history."
    });
  }
};


// ==========================================
// RESTORE VOLUNTEER AVAILABILITY SAFELY
// A volunteer must not be released if another
// active assignment exists.
// ==========================================
const restoreVolunteerAvailability = async responderIds => {
  const uniqueIds = [
    ...new Set(
      responderIds
        .filter(Boolean)
        .map(id => id.toString())
    )
  ];

  const releasedResponderIds = [];

  for (const responderId of uniqueIds) {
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

    const releasedResponder = await Responder.findOneAndUpdate(
      {
        _id: responderId,
        responderType: "volunteer",
        isVerified: true,
        verificationStatus: "approved"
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
      releasedResponderIds.push(
        releasedResponder._id.toString()
      );
    }
  }

  return releasedResponderIds;
};


// ==========================================
// CANCEL AN EMERGENCY INCIDENT
// ==========================================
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

    if (!mongoose.isValidObjectId(req.params.incidentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid incident ID."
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

    // Fetch assignments before changing their statuses.
    const assignmentsToCancel = await IncidentAssignment.find({
      incident: incident._id,
      status: {
        $in: ["offered", "accepted", "responding"]
      }
    }).select("responder status");

    const reservedResponderIds = assignmentsToCancel
      .filter(assignment =>
        ["accepted", "responding"].includes(assignment.status)
      )
      .map(assignment => assignment.responder);

    // Atomically mark the incident as cancelled first.
    // This prevents it from being selected during rematching.
    const cancelledIncident =
      await EmergencyIncident.findOneAndUpdate(
        {
          _id: incident._id,
          status: {
            $in: ["active", "acknowledged", "responding"]
          }
        },
        {
          $set: {
            status: "cancelled",
            cancelledAt: now
          }
        },
        {
          new: true,
          runValidators: true
        }
      );

    if (!cancelledIncident) {
      return res.status(409).json({
        success: false,
        message: "The incident status has changed. Please refresh and try again."
      });
    }

    // Cancel pending offers.
    await IncidentAssignment.updateMany(
      {
        incident: cancelledIncident._id,
        status: "offered"
      },
      {
        $set: {
          status: "cancelled"
        }
      }
    );

    // Cancel accepted/responding assignments.
    await IncidentAssignment.updateMany(
      {
        incident: cancelledIncident._id,
        status: {
          $in: ["accepted", "responding"]
        }
      },
      {
        $set: {
          status: "cancelled",
          completedAt: now
        }
      }
    );

    // Stop associated location session.
    if (cancelledIncident.locationSession) {
      await LocationSession.updateOne(
        {
          _id: cancelledIncident.locationSession,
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

      // Revoke temporary location-sharing links.
      await LocationShareGrant.updateMany(
        {
          session: cancelledIncident.locationSession,
          owner: user._id,
          revokedAt: null
        },
        {
          $set: {
            revokedAt: now
          }
        }
      );
    }

    // Restore availability for released volunteers.
    const releasedResponderIds =
      await restoreVolunteerAvailability(
        reservedResponderIds
      );

    // Search for waiting incidents after cancellation.
    for (const responderId of releasedResponderIds) {
      try {
        const rematchResult =
          await rematchWaitingIncidentsForResponder(
            responderId
          );

        console.log(
          `Volunteer ${responderId} rematching after cancellation:`,
          rematchResult
        );

      } catch (rematchError) {
        // A matching failure must not undo cancellation.
        console.error(
          `Rematching failed for volunteer ${responderId}:`,
          rematchError
        );
      }
    }

    return res.status(200).json({
      success: true,

      message: "Emergency incident cancelled. Location sharing has been stopped.",

      incident: {
        id: cancelledIncident._id,
        incidentNumber: cancelledIncident.incidentNumber,
        status: cancelledIncident.status,
        cancelledAt: cancelledIncident.cancelledAt
      }
    });

  } catch (error) {
    console.error(
      "Cancel emergency incident error:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Unable to cancel emergency incident."
    });
  }
};


module.exports = {
  createEmergencyIncident,
  getMyIncidentStatus,
  getMyIncidentHistory,
  cancelEmergencyIncident
};
