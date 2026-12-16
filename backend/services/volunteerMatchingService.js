
const Responder = require("../models/Responder");
const EmergencyIncident = require("../models/EmergencyIncident");
const IncidentAssignment = require("../models/IncidentAssignment");

const {
  notifyVolunteerBrowser
} = require("./pushNotificationService");

const {
  notifyVolunteers
} = require("./notificationService");

// ==========================================
// VOLUNTEER MATCHING CONFIGURATION
// ==========================================
const SEARCH_RADIUS_KM = 10;
const LOCATION_FRESHNESS_MINUTES = 2;


// ==========================================
// CALCULATE DISTANCE BETWEEN TWO LOCATIONS
// ==========================================
const calculateDistance = (
  latitude1,
  longitude1,
  latitude2,
  longitude2
) => {
  const earthRadiusKm = 6371;

  const toRadians = degrees =>
    degrees * (Math.PI / 180);

  const latDifference = toRadians(
    latitude2 - latitude1
  );

  const lonDifference = toRadians(
    longitude2 - longitude1
  );

  const a =
    Math.sin(latDifference / 2) ** 2 +
    Math.cos(toRadians(latitude1)) *
      Math.cos(toRadians(latitude2)) *
      Math.sin(lonDifference / 2) ** 2;

  const c =
    2 * Math.atan2(
      Math.sqrt(a),
      Math.sqrt(1 - a)
    );

  return earthRadiusKm * c;
};


// ==========================================
// CHECK WHETHER VOLUNTEER LOCATION IS FRESH
// ==========================================
const hasFreshLocation = responder => {
  if (
    !responder.location ||
    typeof responder.location.latitude !== "number" ||
    typeof responder.location.longitude !== "number" ||
    !responder.locationUpdatedAt
  ) {
    return false;
  }

  const freshnessLimit = new Date(
    Date.now() -
      LOCATION_FRESHNESS_MINUTES * 60 * 1000
  );

  return (
    new Date(responder.locationUpdatedAt) >=
    freshnessLimit
  );
};


// ==========================================
// REMATCH A RELEASED VOLUNTEER WITH ALL
// ELIGIBLE WAITING EMERGENCY INCIDENTS
//
// IMPORTANT:
// Multiple offered assignments are allowed.
// Only an accepted/responding assignment makes
// the volunteer unavailable for further offers.
// ==========================================
const rematchWaitingIncidentsForResponder = async (
  responderId
) => {
  try {
    // ==========================================
    // CHECK VOLUNTEER ELIGIBILITY
    // ==========================================
    const responder = await Responder.findOne({
      _id: responderId,
      responderType: "volunteer",
      verificationStatus: "approved",
      isVerified: true,
      isAvailable: true
    });

    if (!responder) {
      return {
        success: false,
        reason: "Volunteer is not eligible.",
        offersCreated: 0
      };
    }

    if (!hasFreshLocation(responder)) {
      return {
        success: false,
        reason: "Volunteer location is not fresh.",
        offersCreated: 0
      };
    }

    // ==========================================
    // DO NOT MATCH IF VOLUNTEER HAS ACCEPTED
    // ANOTHER INCIDENT
    // ==========================================
    const hasActiveAssignment =
      await IncidentAssignment.exists({
        responder: responder._id,
        status: {
          $in: ["accepted", "responding"]
        }
      });

    if (hasActiveAssignment) {
      return {
        success: false,
        reason: "Volunteer already has an active assignment.",
        offersCreated: 0
      };
    }

    // ==========================================
    // FIND ALL ACTIVE, UNCLAIMED INCIDENTS
    // ==========================================
    const waitingIncidents =
      await EmergencyIncident.find({
        status: {
          $in: ["active", "acknowledged"]
        },
        assignedResponder: null
      }).sort({
        startedAt: 1,
        createdAt: 1
      });

    const createdAssignments = [];

    // ==========================================
    // CHECK EVERY WAITING INCIDENT
    // ==========================================
    for (const incident of waitingIncidents) {

      // ------------------------------------------
      // RECHECK VOLUNTEER STATUS
      // ------------------------------------------
      const latestResponder =
        await Responder.findOne({
          _id: responder._id,
          responderType: "volunteer",
          verificationStatus: "approved",
          isVerified: true,
          isAvailable: true
        });

      if (
        !latestResponder ||
        !hasFreshLocation(latestResponder)
      ) {
        console.log(
          `Stopping matching for volunteer ${responder._id}. ` +
          "Volunteer is no longer eligible."
        );

        break;
      }

      // ------------------------------------------
      // STOP IF VOLUNTEER HAS ACCEPTED AN INCIDENT
      // ------------------------------------------
      const latestActiveAssignment =
        await IncidentAssignment.exists({
          responder: responder._id,
          status: {
            $in: ["accepted", "responding"]
          }
        });

      if (latestActiveAssignment) {
        console.log(
          `Stopping matching for volunteer ${responder._id}. ` +
          "Volunteer has accepted an incident."
        );

        break;
      }

      // ------------------------------------------
      // GET INCIDENT LOCATION
      // ------------------------------------------
      const incidentLatitude =
        incident.initialLocation?.latitude;

      const incidentLongitude =
        incident.initialLocation?.longitude;

      if (
        typeof incidentLatitude !== "number" ||
        typeof incidentLongitude !== "number"
      ) {
        continue;
      }

      // ------------------------------------------
      // CHECK DISTANCE
      // ------------------------------------------
      const distance = calculateDistance(
        latestResponder.location.latitude,
        latestResponder.location.longitude,
        incidentLatitude,
        incidentLongitude
      );

      if (distance > SEARCH_RADIUS_KM) {
        continue;
      }

      // ------------------------------------------
      // RECHECK INCIDENT STATUS AND OWNERSHIP
      // ------------------------------------------
      const latestIncident =
        await EmergencyIncident.findOne({
          _id: incident._id,
          status: {
            $in: ["active", "acknowledged"]
          },
          assignedResponder: null
        });

      if (!latestIncident) {
        continue;
      }

      // ------------------------------------------
      // DO NOT MATCH AN INCIDENT ALREADY BEING
      // HANDLED BY ANOTHER VOLUNTEER
      // ------------------------------------------
      const incidentAlreadyBeingHandled =
        await IncidentAssignment.exists({
          incident: latestIncident._id,
          status: {
            $in: ["accepted", "responding"]
          }
        });

      if (incidentAlreadyBeingHandled) {
        continue;
      }

      // ------------------------------------------
      // DO NOT CREATE DUPLICATE ASSIGNMENTS
      // FOR THE SAME VOLUNTEER AND INCIDENT
      // ------------------------------------------
      const previousAssignment =
        await IncidentAssignment.exists({
          incident: latestIncident._id,
          responder: responder._id
        });

      if (previousAssignment) {
        continue;
      }

      // ==========================================
      // CREATE A NEW OFFER
      //
      // Existing offered assignments are allowed.
      // They must NOT block another offer.
      // ==========================================
      let assignment;

      try {
        assignment = await IncidentAssignment.create({
          incident: latestIncident._id,
          responder: responder._id,
          status: "offered"
        });

      } catch (error) {

        // Another matching request may have created
        // the same volunteer-incident assignment.
        if (error.code === 11000) {
          continue;
        }

        throw error;
      }

      // ------------------------------------------
      // RECHECK WHETHER ANOTHER VOLUNTEER CLAIMED
      // THE INCIDENT WHILE THIS OFFER WAS CREATED
      // ------------------------------------------
      const incidentAfterOffer =
        await EmergencyIncident.findOne({
          _id: latestIncident._id,
          status: {
            $in: ["active", "acknowledged"]
          },
          assignedResponder: null
        });

      if (!incidentAfterOffer) {
        await IncidentAssignment.updateOne(
          {
            _id: assignment._id,
            status: "offered"
          },
          {
            $set: {
              status: "cancelled",
              cancellationReason:
                "Another volunteer is already assisting this incident."
            }
          }
        );

        console.log(
          `Offer cancelled for volunteer ${responder._id}. ` +
          `Incident ${latestIncident.incidentNumber} ` +
          "was claimed by another volunteer."
        );

        continue;
      }

      createdAssignments.push({
        incidentId: latestIncident._id,
        assignmentId: assignment._id,
        incidentNumber: latestIncident.incidentNumber,
        distanceKm: Number(distance.toFixed(2))
      });

      console.log(
        `Volunteer ${responder._id} received an offer for ` +
        `incident ${latestIncident.incidentNumber}. ` +
        `Distance: ${distance.toFixed(2)} km`
      );

      // ==========================================
      // SEND BROWSER PUSH NOTIFICATION
      // ==========================================
      try {
        const pushResult =
          await notifyVolunteerBrowser(
            latestResponder,
            latestIncident
          );

        console.log(
          `Browser push notification for incident ` +
          `${latestIncident.incidentNumber}:`,
          pushResult?.status
        );

      } catch (error) {
        console.error(
          `Browser push notification failed for incident ` +
          `${latestIncident.incidentNumber}:`,
          error.message
        );
      }

      // ==========================================
      // SEND SMS AND WHATSAPP NOTIFICATIONS
      // ==========================================
      try {
        await notifyVolunteers({
          responders: [latestResponder],
          incidentNumber: latestIncident.incidentNumber,
          latitude: incidentLatitude,
          longitude: incidentLongitude
        });

      } catch (error) {
        console.error(
          `SMS/WhatsApp notification failed for incident ` +
          `${latestIncident.incidentNumber}:`,
          error.message
        );
      }

      // ==========================================
      // IMPORTANT:
      // Do not return here.
      // Continue checking the remaining active incidents.
      // ==========================================
    }

    // ==========================================
    // RETURN ALL CREATED OFFERS
    // ==========================================
    if (createdAssignments.length > 0) {
      return {
        success: true,
        message: "All eligible waiting incidents have been offered to the volunteer.",
        offersCreated: createdAssignments.length,
        assignments: createdAssignments
      };
    }

    return {
      success: true,
      message: "No new eligible waiting incidents were found.",
      offersCreated: 0,
      assignments: []
    };

  } catch (error) {
    console.error(
      "Rematch waiting incidents error:",
      error
    );

    return {
      success: false,
      reason: "Rematching failed.",
      offersCreated: 0
    };
  }
};


// ==========================================
// EXPORT SERVICE FUNCTIONS
// ==========================================
module.exports = {
  calculateDistance,
  hasFreshLocation,
  rematchWaitingIncidentsForResponder
};
