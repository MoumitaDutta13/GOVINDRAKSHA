const mongoose = require("mongoose");

const Responder = require("../models/Responder");
const User = require("../models/User");
const EmergencyIncident = require("../models/EmergencyIncident");
const IncidentAssignment = require("../models/IncidentAssignment");
const LocationSession = require("../models/LocationSession");
const LocationShareGrant = require("../models/LocationShareGrant");

const {
  rematchWaitingIncidentsForResponder
} = require("../services/volunteerMatchingService");


// Calculate the approximate straight-line distance between two GPS coordinates.
const calculateDistanceKm = (latitude1, longitude1, latitude2, longitude2) => {
  const toRadians = (degrees) => degrees * (Math.PI / 180);
  const earthRadiusKm = 6371;

  const latitudeDifference = toRadians(latitude2 - latitude1);
  const longitudeDifference = toRadians(longitude2 - longitude1);

  const haversine =
    Math.sin(latitudeDifference / 2) ** 2 +
    Math.cos(toRadians(latitude1)) *
      Math.cos(toRadians(latitude2)) *
      Math.sin(longitudeDifference / 2) ** 2;

  const angularDistance =
    2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));

  return earthRadiusKm * angularDistance;
};

const hasValidCoordinates = (location) =>
  location &&
  Number.isFinite(location.latitude) &&
  Number.isFinite(location.longitude) &&
  location.latitude >= -90 &&
  location.latitude <= 90 &&
  location.longitude >= -180 &&
  location.longitude <= 180;


// ==========================================
// GET ALL VOLUNTEERS
// ==========================================
const getAllVolunteers = async (req, res) => {
  try {
    const volunteers = await Responder.find({
      responderType: "volunteer"
    })
      .populate(
        "user",
        "fullName email phoneNumber isActive"
      )
      .sort({
        createdAt: -1
      });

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


// ==========================================
// GET PENDING VOLUNTEERS
// ==========================================
const getPendingVolunteers = async (req, res) => {
  try {
    const volunteers = await Responder.find({
      responderType: "volunteer",
      verificationStatus: "pending"
    })
      .populate(
        "user",
        "fullName email phoneNumber isActive"
      )
      .sort({
        createdAt: -1
      });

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


// ==========================================
// APPROVE VOLUNTEER
// ==========================================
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


// ==========================================
// REJECT VOLUNTEER
// ==========================================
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


// ==========================================
// GET ALL EMERGENCY INCIDENTS WITH LOCATION
// Includes the woman's latest shared location,
// the assigned volunteer's latest location,
// and the approximate distance between them.
// ==========================================
const getAllEmergencyIncidents = async (req, res) => {
  try {
    const incidents = await EmergencyIncident.find()
      .populate(
        "user",
        "fullName email phoneNumber"
      )
      .populate(
        "locationSession",
        "isActive location startedAt lastUpdated endedAt"
      )
      .populate(
        "assignedResponder",
        "fullName phoneNumber location locationUpdatedAt responderType"
      )
      .sort({
        startedAt: -1
      });

    const incidentsWithLocationDetails = incidents.map((incident) => {
      const incidentData = incident.toObject();

      const womanSession = incidentData.locationSession;
      const womanCoordinates = womanSession?.location || null;

      const assignedVolunteer = incidentData.assignedResponder;
      const volunteerCoordinates = assignedVolunteer?.location || null;

      const womanHasLocation = hasValidCoordinates(womanCoordinates);
      const volunteerHasLocation = hasValidCoordinates(volunteerCoordinates);

      const distanceKm =
        womanHasLocation && volunteerHasLocation
          ? Number(
              calculateDistanceKm(
                womanCoordinates.latitude,
                womanCoordinates.longitude,
                volunteerCoordinates.latitude,
                volunteerCoordinates.longitude
              ).toFixed(2)
            )
          : null;

      return {
        ...incidentData,

        // Explicit location fields make the admin response
        // straightforward to consume in the dashboard.
        locationDetails: {
          woman: {
            available: womanHasLocation,
            latitude: womanHasLocation ? womanCoordinates.latitude : null,
            longitude: womanHasLocation ? womanCoordinates.longitude : null,
            accuracy: womanHasLocation
              ? womanCoordinates.accuracy ?? null
              : null,
            lastUpdated: womanSession?.lastUpdated || null,
            isSessionActive: womanSession?.isActive ?? false
          },

          volunteer: {
            available: volunteerHasLocation,
            responderId: assignedVolunteer?._id || null,
            name: assignedVolunteer?.fullName || null,
            phoneNumber: assignedVolunteer?.phoneNumber || null,
            latitude: volunteerHasLocation
              ? volunteerCoordinates.latitude
              : null,
            longitude: volunteerHasLocation
              ? volunteerCoordinates.longitude
              : null,
            accuracy: volunteerHasLocation
              ? volunteerCoordinates.accuracy ?? null
              : null,
            lastUpdated: assignedVolunteer?.locationUpdatedAt || null
          },

          // This is a straight-line GPS distance, not a road/travel distance.
          distanceKm
        }
      };
    });

    return res.status(200).json({
      success: true,
      count: incidentsWithLocationDetails.length,
      incidents: incidentsWithLocationDetails
    });

  } catch (error) {
    console.error("Get emergency incidents error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve emergency incidents."
    });
  }
};


// ==========================================
// CLEAN UP ASSIGNMENTS, LOCATION SESSION
// AND SHARING GRANTS WHEN INCIDENT IS RESOLVED
// ==========================================
const cleanupResolvedIncident = async incident => {
  const now = new Date();

  const assignments = await IncidentAssignment.find({
    incident: incident._id
  });

  const responderIdsToCheck = [
    ...new Set(
      assignments
        .filter(item =>
          ["accepted", "responding"].includes(item.status)
        )
        .map(item => item.responder?.toString())
        .filter(Boolean)
    )
  ];

  // Cancel offers that have not been accepted.
  await IncidentAssignment.updateMany(
    {
      incident: incident._id,
      status: "offered"
    },
    {
      $set: {
        status: "cancelled"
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

  // Stop the incident's location session.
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

    // Revoke active location-sharing grants.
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

  // Restore availability and rematch each released volunteer.
  for (const responderId of responderIdsToCheck) {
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

      const restoredResponder =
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

      if (restoredResponder) {
        try {
          const rematchResult =
            await rematchWaitingIncidentsForResponder(
              responderId
            );

          console.log(
            `Volunteer ${responderId} rematching result:`,
            rematchResult
          );

        } catch (rematchError) {
          // Rematching failure must not undo resolution.
          console.error(
            `Rematching failed for volunteer ${responderId}:`,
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
// SHARED INCIDENT STATUS UPDATE
// ==========================================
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

    const incident = await EmergencyIncident.findById(
      incidentId
    );

    if (!incident) {
      return res.status(404).json({
        success: false,
        message: "Emergency incident not found."
      });
    }

    if (incident.status !== expectedStatus) {
      return res.status(409).json({
        success: false,
        message:
          `This incident cannot move to ${newStatus} ` +
          `from its current status: ${incident.status}.`
      });
    }

    const now = new Date();

    // Atomically update the incident status first.
    // This prevents the resolved incident from being
    // selected again during volunteer rematching.
    const updateFields = {
      status: newStatus
    };

    if (newStatus === "resolved") {
      updateFields.resolvedAt = now;
      updateFields.resolutionNote =
        typeof req.body.resolutionNote === "string"
          ? req.body.resolutionNote.trim().slice(0, 500)
          : "";
    }

    if (newStatus === "acknowledged") {
      updateFields.acknowledgedAt = now;
    }

    const updatedIncident =
      await EmergencyIncident.findOneAndUpdate(
        {
          _id: incidentId,
          status: expectedStatus
        },
        {
          $set: updateFields
        },
        {
          new: true,
          runValidators: true
        }
      );

    if (!updatedIncident) {
      return res.status(409).json({
        success: false,
        message: "The incident status has changed. Please refresh and try again."
      });
    }

    // Once the incident is marked resolved, clean up
    // assignments and location sharing.
    if (newStatus === "resolved") {
      try {
        await cleanupResolvedIncident(updatedIncident);

      } catch (cleanupError) {
        console.error(
          "Resolved incident cleanup error:",
          cleanupError
        );

        // The incident remains resolved. The error is logged
        // so that cleanup can be investigated separately.
      }
    }

    return res.status(200).json({
      success: true,
      message: `Incident status updated to ${newStatus}.`,
      incident: updatedIncident
    });

  } catch (error) {
    console.error("Update incident status error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update incident status."
    });
  }
};


// ==========================================
// ACKNOWLEDGE INCIDENT: ACTIVE -> ACKNOWLEDGED
// ==========================================
const acknowledgeIncident = async (req, res) => {
  return changeIncidentStatus(
    req,
    res,
    "active",
    "acknowledged"
  );
};


// ==========================================
// MARK INCIDENT AS RESPONDING:
// ACKNOWLEDGED -> RESPONDING
// ==========================================
const markIncidentResponding = async (req, res) => {
  return changeIncidentStatus(
    req,
    res,
    "acknowledged",
    "responding"
  );
};


// ==========================================
// RESOLVE INCIDENT: RESPONDING -> RESOLVED
// ==========================================
const resolveIncident = async (req, res) => {
  return changeIncidentStatus(
    req,
    res,
    "responding",
    "resolved"
  );
};


// ==========================================
// EXPORT CONTROLLERS
// ==========================================


// GET WOMEN AND VOLUNTEER USER ACCOUNTS (NEVER EXPOSE ADMIN ACCOUNTS)
const getManagedUsers = async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const requestedLimit = Number.parseInt(req.query.limit, 10) || 1000;
    const limit = Math.min(Math.max(requestedLimit, 1), 1000);
    const search = typeof req.query.search === "string"
      ? req.query.search.trim().slice(0, 100)
      : "";

    const filter = {
      role: { $in: ["woman", "volunteer"] }
    };

    if (search) {
      const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const searchRegex = new RegExp(escapedSearch, "i");
      filter.$or = [
        { fullName: searchRegex },
        { email: searchRegex },
        { phoneNumber: searchRegex }
      ];
    }

    const [users, total] = await Promise.all([
      User.find(filter)
        .select("-passwordHash -__v")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      User.countDocuments(filter)
    ]);

    return res.status(200).json({
      success: true,
      count: users.length,
      total,
      page,
      limit,
      users
    });
  } catch (error) {
    console.error("Get managed users error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to retrieve user accounts."
    });
  }
};


// ACTIVATE OR DEACTIVATE A WOMAN/VOLUNTEER ACCOUNT
const updateManagedUserStatus = async (req, res) => {
  try {
    const { userId } = req.params;

    if (!mongoose.isValidObjectId(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID."
      });
    }

    if (typeof req.body.isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be true or false."
      });
    }

    const account = await User.findOne({
      _id: userId,
      role: { $in: ["woman", "volunteer"] }
    });

    if (!account) {
      return res.status(404).json({
        success: false,
        message: "User account not found or cannot be managed."
      });
    }

    account.isActive = req.body.isActive;
    await account.save();

    // An inactive volunteer must not receive new emergency assignments.
    // Reactivating the account does not automatically mark the responder available.
    if (account.role === "volunteer" && !account.isActive) {
      await Responder.updateOne(
        { user: account._id, responderType: "volunteer" },
        { $set: { isAvailable: false } }
      );
    }

    const safeAccount = account.toObject();
    delete safeAccount.passwordHash;
    delete safeAccount.__v;

    return res.status(200).json({
      success: true,
      message: `User account ${account.isActive ? "activated" : "deactivated"} successfully.`,
      user: safeAccount
    });
  } catch (error) {
    console.error("Update managed user status error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to update user account status."
    });
  }
};


// GET ALL EXISTING RESPONDER RECORDS WITHOUT CREATING REGISTRATION WORKFLOWS
const getAllResponderRecords = async (req, res) => {
  try {
    const responders = await Responder.find({
      responderType: {
        $in: ["volunteer", "rescue_organization", "authorized_official"]
      }
    })
      .select("-__v")
      .populate("user", "fullName email phoneNumber role isActive")
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: responders.length,
      responders
    });
  } catch (error) {
    console.error("Get responder records error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to retrieve responder records."
    });
  }
};


// ==========================================
// INCIDENT REPORTS
// Optional filters: startDate, endDate, status, incidentType.
// Date-only filters are interpreted as calendar dates in server local time.
// ==========================================
const getIncidentReports = async (req, res) => {
  try {
    const { startDate, endDate, status, incidentType } = req.query;
    const filter = {};
    const allowedStatuses = ["active", "acknowledged", "responding", "resolved", "cancelled"];
    const allowedTypes = ["sos", "manual_emergency"];

    if (startDate || endDate) {
      filter.startedAt = {};
      if (startDate) {
        const parsedStart = new Date(`${startDate}T00:00:00`);
        if (Number.isNaN(parsedStart.getTime())) {
          return res.status(400).json({ success: false, message: "Invalid startDate. Use YYYY-MM-DD." });
        }
        filter.startedAt.$gte = parsedStart;
      }
      if (endDate) {
        const parsedEnd = new Date(`${endDate}T23:59:59.999`);
        if (Number.isNaN(parsedEnd.getTime())) {
          return res.status(400).json({ success: false, message: "Invalid endDate. Use YYYY-MM-DD." });
        }
        filter.startedAt.$lte = parsedEnd;
      }
      if (startDate && endDate && filter.startedAt.$gte > filter.startedAt.$lte) {
        return res.status(400).json({ success: false, message: "startDate cannot be after endDate." });
      }
    }

    if (status && status !== "all") {
      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({ success: false, message: "Invalid incident status filter." });
      }
      filter.status = status;
    }

    if (incidentType && incidentType !== "all") {
      if (!allowedTypes.includes(incidentType)) {
        return res.status(400).json({ success: false, message: "Invalid incident type filter." });
      }
      filter.incidentType = incidentType;
    }

    const incidents = await EmergencyIncident.find(filter)
      .populate("user", "fullName email phoneNumber")
      .populate("assignedResponder", "fullName phoneNumber organizationName responderType")
      .sort({ startedAt: -1 })
      .lean();

    const incidentIds = incidents.map((item) => item._id);
    const assignments = incidentIds.length
      ? await IncidentAssignment.find({ incident: { $in: incidentIds } })
          .populate("responder", "fullName phoneNumber organizationName responderType")
          .sort({ acceptedAt: 1, offeredAt: 1 })
          .lean()
      : [];

    const byIncident = new Map();
    for (const assignment of assignments) {
      const key = String(assignment.incident);
      if (!byIncident.has(key)) byIncident.set(key, []);
      byIncident.get(key).push(assignment);
    }

    const reports = incidents.map((incident) => {
      const incidentAssignments = byIncident.get(String(incident._id)) || [];
      const acceptedAssignments = incidentAssignments
        .filter((item) => item.acceptedAt)
        .sort((a, b) => new Date(a.acceptedAt) - new Date(b.acceptedAt));
      const firstAccepted = acceptedAssignments[0] || null;
      const responseTimeMinutes = firstAccepted
        ? Number(Math.max(0, (new Date(firstAccepted.acceptedAt) - new Date(incident.startedAt)) / 60000).toFixed(2))
        : null;
      const assignedResponder = incident.assignedResponder || firstAccepted?.responder || null;
      return {
        ...incident,
        incidentType: incident.incidentType || "sos",
        assignedVolunteerName: assignedResponder?.fullName || assignedResponder?.organizationName || null,
        assignedVolunteerPhone: assignedResponder?.phoneNumber || null,
        firstAcceptedAt: firstAccepted?.acceptedAt || null,
        responseTimeMinutes,
        resolutionDate: incident.resolvedAt || null,
        assignments: incidentAssignments.map((item) => ({
          _id: item._id,
          status: item.status,
          offeredAt: item.offeredAt,
          acceptedAt: item.acceptedAt,
          completedAt: item.completedAt,
          responderName: item.responder?.fullName || item.responder?.organizationName || null
        }))
      };
    });

    return res.status(200).json({ success: true, count: reports.length, reports });
  } catch (error) {
    console.error("Get incident reports error:", error);
    return res.status(500).json({ success: false, message: "Unable to generate incident reports." });
  }
};


// ==========================================
// PERFORMANCE ANALYTICS
// Acceptance rate = accepted/responding/completed assignments divided by
// non-cancelled offers. Resolution rate = resolved incidents / all incidents.
// Average response time uses each incident's first accepted assignment only.
// ==========================================
const getPerformanceAnalytics = async (req, res) => {
  try {
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const [registeredUsers, registeredWomen, approvedVolunteers, totalEmergencyAlerts,
      resolvedIncidents, cancelledIncidents, statusCounts, allIncidents, allAssignments,
      recentIncidents, recentAcceptedAssignments, volunteerAssignmentStats] = await Promise.all([
      User.countDocuments({ role: { $in: ["woman", "volunteer"] } }),
      User.countDocuments({ role: "woman" }),
      Responder.countDocuments({ responderType: "volunteer", verificationStatus: "approved", isVerified: true }),
      EmergencyIncident.countDocuments(),
      EmergencyIncident.countDocuments({ status: "resolved" }),
      EmergencyIncident.countDocuments({ status: "cancelled" }),
      EmergencyIncident.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      EmergencyIncident.find({}).select("_id startedAt status").lean(),
      IncidentAssignment.find({}).select("incident responder status offeredAt acceptedAt completedAt").lean(),
      EmergencyIncident.find({ startedAt: { $gte: thirtyDaysAgo } }).select("user").lean(),
      IncidentAssignment.find({ status: { $in: ["accepted", "responding", "completed"] }, acceptedAt: { $gte: thirtyDaysAgo } }).select("responder").lean(),
      IncidentAssignment.aggregate([
        { $group: { _id: "$responder", totalOffers: { $sum: { $cond: [{ $ne: ["$status", "cancelled"] }, 1, 0] } },
          acceptedAssignments: { $sum: { $cond: [{ $in: ["$status", ["accepted", "responding", "completed"]] }, 1, 0] } },
          completedAssignments: { $sum: { $cond: [{ $eq: ["$status", "completed"] }, 1, 0] } } } },
        { $sort: { acceptedAssignments: -1, completedAssignments: -1 } }
      ])
    ]);

    const incidentStartById = new Map(allIncidents.map((item) => [String(item._id), item.startedAt]));
    const firstAcceptanceByIncident = new Map();
    for (const assignment of allAssignments) {
      if (!assignment.acceptedAt) continue;
      const key = String(assignment.incident);
      const previous = firstAcceptanceByIncident.get(key);
      if (!previous || new Date(assignment.acceptedAt) < new Date(previous)) {
        firstAcceptanceByIncident.set(key, assignment.acceptedAt);
      }
    }
    const responseDurations = [];
    for (const [incidentId, acceptedAt] of firstAcceptanceByIncident) {
      const startedAt = incidentStartById.get(incidentId);
      if (startedAt && new Date(acceptedAt) >= new Date(startedAt)) {
        responseDurations.push((new Date(acceptedAt) - new Date(startedAt)) / 60000);
      }
    }
    const averageResponseTimeMinutes = responseDurations.length
      ? Number((responseDurations.reduce((sum, value) => sum + value, 0) / responseDurations.length).toFixed(2))
      : null;

    const validOffers = allAssignments.filter((item) => item.status !== "cancelled").length;
    const acceptedOffers = allAssignments.filter((item) => ["accepted", "responding", "completed"].includes(item.status)).length;
    const completedAssignments = allAssignments.filter((item) => item.status === "completed").length;
    const volunteerAcceptanceRate = validOffers ? Number((acceptedOffers / validOffers * 100).toFixed(2)) : 0;
    const successfulAssistanceRate = totalEmergencyAlerts ? Number((resolvedIncidents / totalEmergencyAlerts * 100).toFixed(2)) : 0;

    const activeUserIds = new Set();
    recentIncidents.forEach((item) => { if (item.user) activeUserIds.add(String(item.user)); });
    const recentResponderIds = [...new Set(recentAcceptedAssignments.map((item) => String(item.responder)).filter(Boolean))];
    if (recentResponderIds.length) {
      const recentResponders = await Responder.find({ _id: { $in: recentResponderIds } }).select("user").lean();
      recentResponders.forEach((item) => { if (item.user) activeUserIds.add(String(item.user)); });
    }

    const monthlyStart = new Date(now.getFullYear(), now.getMonth() - 5, 1);
    const monthlyIncidents = await EmergencyIncident.aggregate([
      { $match: { startedAt: { $gte: monthlyStart } } },
      { $group: { _id: { year: { $year: "$startedAt" }, month: { $month: "$startedAt" } },
        incidents: { $sum: 1 },
        resolved: { $sum: { $cond: [{ $eq: ["$status", "resolved"] }, 1, 0] } },
        cancelled: { $sum: { $cond: [{ $eq: ["$status", "cancelled"] }, 1, 0] } },
        active: { $sum: { $cond: [{ $in: ["$status", ["active", "acknowledged", "responding"]] }, 1, 0] } } } },
      { $sort: { "_id.year": 1, "_id.month": 1 } }
    ]);

    const statusSummary = { active: 0, acknowledged: 0, responding: 0, resolved: 0, cancelled: 0 };
    statusCounts.forEach((item) => { if (Object.prototype.hasOwnProperty.call(statusSummary, item._id)) statusSummary[item._id] = item.count; });

    const volunteerPerformance = volunteerAssignmentStats.map((item) => ({
      responderId: item._id,
      totalOffers: item.totalOffers,
      acceptedAssignments: item.acceptedAssignments,
      completedAssignments: item.completedAssignments,
      acceptanceRate: item.totalOffers ? Number((item.acceptedAssignments / item.totalOffers * 100).toFixed(2)) : 0
    }));

    return res.status(200).json({
      success: true,
      generatedAt: now,
      metrics: {
        registeredUsers, registeredWomen, approvedVolunteers, totalEmergencyAlerts,
        resolvedIncidents, cancelledIncidents, completedAssignments,
        averageResponseTimeMinutes, successfulAssistanceRate,
        volunteerResponseRate: volunteerAcceptanceRate,
        volunteerAcceptanceRate,
        monthlyActiveUsersLast30Days: activeUserIds.size,
        incidentStatusCounts: statusSummary,
        totalAssignmentOffers: validOffers,
        acceptedAssignments: acceptedOffers
      },
      monthlyIncidents,
      volunteerPerformance
    });
  } catch (error) {
    console.error("Get performance analytics error:", error);
    return res.status(500).json({ success: false, message: "Unable to generate performance analytics." });
  }
};


module.exports = {
  getManagedUsers,
  updateManagedUserStatus,
  getAllResponderRecords,
  getAllVolunteers,
  getPendingVolunteers,
  approveVolunteer,
  rejectVolunteer,
  getAllEmergencyIncidents,
  acknowledgeIncident,
  markIncidentResponding,
  resolveIncident,
  getIncidentReports,
  getPerformanceAnalytics
};