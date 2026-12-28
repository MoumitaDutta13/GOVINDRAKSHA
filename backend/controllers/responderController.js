
const Responder = require("../models/Responder");
const User = require("../models/User");
const IncidentAssignment = require("../models/IncidentAssignment");

const {
  rematchWaitingIncidentsForResponder
} = require("../services/volunteerMatchingService");

const SEARCH_RADIUS_KM = 10;
const LOCATION_FRESHNESS_MINUTES = 2;

// Calculate distance between two GPS coordinates.
const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const toRadians = (degrees) => degrees * (Math.PI / 180);
  const earthRadius = 6371;

  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) ** 2;

  const c =
    2 *
    Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return earthRadius * c;
};

// Remove private browser subscription data from API responses.
const getSafeResponder = (responder) => {
  const safeResponder = responder.toObject
    ? responder.toObject()
    : { ...responder };

  delete safeResponder.pushSubscriptions;

  return safeResponder;
};

// GET LOGGED-IN VOLUNTEER PROFILE
const getMyResponderProfile = async (req, res) => {
  try {
    if (req.user.role !== "volunteer") {
      return res.status(403).json({
        success: false,
        message: "Volunteer access required."
      });
    }

    const responder = await Responder.findOne({
      user: req.user.id
    }).populate(
      "user",
      "fullName email phoneNumber role"
    );

    if (!responder) {
      return res.status(404).json({
        success: false,
        message: "Volunteer profile not found."
      });
    }

    return res.status(200).json({
      success: true,
      responder: getSafeResponder(responder)
    });

  } catch (error) {
    console.error("Get responder profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch volunteer profile."
    });
  }
};

// UPDATE VOLUNTEER ACCOUNT DETAILS AND PROFILE PHOTO
const updateMyResponderProfile = async (req, res) => {
  try {
    if (req.user.role !== "volunteer") {
      return res.status(403).json({
        success: false,
        message: "Volunteer access required."
      });
    }

    const fullName = typeof req.body.fullName === "string"
      ? req.body.fullName.trim()
      : "";

    const email = typeof req.body.email === "string"
      ? req.body.email.trim().toLowerCase()
      : "";

    const phoneNumber = typeof req.body.phoneNumber === "string"
      ? req.body.phoneNumber.trim()
      : "";

    const profilePhoto = req.body.profilePhoto;

    if (!fullName || fullName.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid name (maximum 100 characters)."
      });
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(email) || email.length > 254) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid email address."
      });
    }

    if (!phoneNumber || phoneNumber.length > 20) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid phone number (maximum 20 characters)."
      });
    }

    // Only small, browser-validated image data URLs are accepted.
    if (
      profilePhoto !== undefined &&
      profilePhoto !== "" &&
      (
        typeof profilePhoto !== "string" ||
        profilePhoto.length > 1500000 ||
        !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(profilePhoto)
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Profile photo must be a JPG, PNG or WebP image smaller than 1 MB."
      });
    }

    const [user, responder] = await Promise.all([
      User.findById(req.user.id),
      Responder.findOne({ user: req.user.id })
    ]);

    if (!user || !responder || responder.responderType !== "volunteer") {
      return res.status(404).json({
        success: false,
        message: "Volunteer profile not found."
      });
    }

    const emailOwner = await User.findOne({
      email,
      _id: { $ne: user._id }
    }).select("_id");

    if (emailOwner) {
      return res.status(409).json({
        success: false,
        message: "This email address is already associated with another account."
      });
    }

    const previousUserDetails = {
      fullName: user.fullName,
      email: user.email,
      phoneNumber: user.phoneNumber
    };

    user.fullName = fullName;
    user.email = email;
    user.phoneNumber = phoneNumber;

    responder.fullName = fullName;
    responder.email = email;
    responder.phoneNumber = phoneNumber;

    if (profilePhoto !== undefined) {
      responder.profilePhoto = profilePhoto;
    }

    await user.save();

    try {
      await responder.save();
    } catch (responderSaveError) {
      // Restore the account details if the responder profile could not be saved.
      user.fullName = previousUserDetails.fullName;
      user.email = previousUserDetails.email;
      user.phoneNumber = previousUserDetails.phoneNumber;

      await user.save();
      throw responderSaveError;
    }

    return res.status(200).json({
      success: true,
      message: "Your volunteer profile has been updated successfully.",
      responder: getSafeResponder(responder)
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This email address is already associated with another account."
      });
    }

    console.error("Update volunteer profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update volunteer profile."
    });
  }
};

// UPDATE VOLUNTEER AVAILABILITY
const updateAvailability = async (req, res) => {
  try {
    if (req.user.role !== "volunteer") {
      return res.status(403).json({
        success: false,
        message: "Volunteer access required."
      });
    }

    const { isAvailable } = req.body;

    if (typeof isAvailable !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "A valid availability status is required."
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

    if (
      isAvailable &&
      (
        !responder.isVerified ||
        responder.verificationStatus !== "approved"
      )
    ) {
      return res.status(403).json({
        success: false,
        message: "Only approved and verified volunteers can become available."
      });
    }

    if (isAvailable) {
      const activeAssignment = await IncidentAssignment.findOne({
        responder: responder._id,
        status: {
          $in: ["accepted", "responding"]
        }
      });

      if (activeAssignment) {
        return res.status(409).json({
          success: false,
          message: "You have an active emergency assignment."
        });
      }

      // A volunteer must have at least one saved browser subscription
      // before becoming available for emergency assignments.
      const hasPushSubscription =
        Array.isArray(responder.pushSubscriptions) &&
        responder.pushSubscriptions.some(
          (subscription) => subscription.endpoint
        );

      if (!hasPushSubscription) {
        return res.status(409).json({
          success: false,
          message: "Enable emergency notifications before going online."
        });
      }
    }

    responder.isAvailable = isAvailable;
    await responder.save();

    // When a volunteer comes online, immediately check for waiting incidents.
    // If the location is stale, the location-update handler will retry matching
    // after a fresh GPS position has been saved.
    if (isAvailable) {
      const rematchResult =
        await rematchWaitingIncidentsForResponder(responder._id);

      console.log(
        `Availability rematching result for volunteer ${responder._id}:`,
        rematchResult
      );
    }

    return res.status(200).json({
      success: true,
      message: isAvailable
        ? "You are now available for emergency assistance."
        : "You are now unavailable.",
      responder: getSafeResponder(responder)
    });

  } catch (error) {
    console.error("Update responder availability error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update volunteer availability."
    });
  }
};

// UPDATE VOLUNTEER GPS LOCATION
const updateResponderLocation = async (req, res) => {
  try {
    if (req.user.role !== "volunteer") {
      return res.status(403).json({
        success: false,
        message: "Volunteer access required."
      });
    }

    const {
      latitude,
      longitude,
      accuracy
    } = req.body;

    if (
      typeof latitude !== "number" ||
      typeof longitude !== "number" ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180 ||
      (
        accuracy !== undefined &&
        (
          typeof accuracy !== "number" ||
          accuracy < 0
        )
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid location coordinates are required."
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

    if (
      !responder.isVerified ||
      responder.verificationStatus !== "approved"
    ) {
      return res.status(403).json({
        success: false,
        message: "Only approved and verified volunteers can share their location."
      });
    }

    if (!responder.isAvailable) {
      return res.status(409).json({
        success: false,
        message: "Become available before sharing your responder location."
      });
    }

    responder.location = {
      latitude,
      longitude,
      accuracy: accuracy ?? null
    };

    responder.locationUpdatedAt = new Date();

    await responder.save();

    // A fresh location may make this volunteer eligible for incidents
    // that were created while they were offline or unavailable.
    if (responder.isAvailable) {
      const rematchResult =
        await rematchWaitingIncidentsForResponder(responder._id);

      console.log(
        `Location-update rematching result for volunteer ${responder._id}:`,
        rematchResult
      );
    }

    return res.status(200).json({
      success: true,
      message: "Volunteer location updated successfully.",
      location: responder.location,
      locationUpdatedAt: responder.locationUpdatedAt
    });

  } catch (error) {
    console.error("Update responder location error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update volunteer location."
    });
  }
};

// GET VAPID PUBLIC KEY FOR BROWSER PUSH SUBSCRIPTION
const getPushPublicKey = async (req, res) => {
  try {
    if (req.user.role !== "volunteer") {
      return res.status(403).json({
        success: false,
        message: "Volunteer access required."
      });
    }

    const publicKey = process.env.VAPID_PUBLIC_KEY;

    if (!publicKey) {
      return res.status(503).json({
        success: false,
        message: "Browser push notifications are not configured on the server."
      });
    }

    return res.status(200).json({
      success: true,
      publicKey
    });

  } catch (error) {
    console.error("Get push public key error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve notification configuration."
    });
  }
};

// SAVE OR UPDATE A VOLUNTEER'S BROWSER PUSH SUBSCRIPTION
const savePushSubscription = async (req, res) => {
  try {
    if (req.user.role !== "volunteer") {
      return res.status(403).json({
        success: false,
        message: "Volunteer access required."
      });
    }

    const { subscription } = req.body;

    if (
      !subscription ||
      typeof subscription.endpoint !== "string" ||
      !subscription.endpoint.startsWith("https://") ||
      !subscription.keys ||
      typeof subscription.keys.p256dh !== "string" ||
      typeof subscription.keys.auth !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "A valid browser push subscription is required."
      });
    }

    // Read only the fields needed for authorization. Do not save this document.
    const responder = await Responder.findOne({
      user: req.user.id
    }).select("_id isVerified verificationStatus");

    if (!responder) {
      return res.status(404).json({
        success: false,
        message: "Volunteer profile not found."
      });
    }

    if (
      !responder.isVerified ||
      responder.verificationStatus !== "approved"
    ) {
      return res.status(403).json({
        success: false,
        message: "Only approved and verified volunteers can enable emergency notifications."
      });
    }

    const newSubscription = {
      endpoint: subscription.endpoint,
      expirationTime: subscription.expirationTime || null,
      keys: {
        p256dh: subscription.keys.p256dh,
        auth: subscription.keys.auth
      }
    };

    /*
     * Atomically replace the subscription for this browser endpoint.
     * The update pipeline filters out the previous endpoint and appends
     * the new subscription in one MongoDB operation.
     *
     * updatePipeline: true tells Mongoose that the update argument
     * is an aggregation pipeline rather than a normal update object.
     */
    const updateResult = await Responder.updateOne(
      {
        _id: responder._id,
        isVerified: true,
        verificationStatus: "approved"
      },
      [
        {
          $set: {
            pushSubscriptions: {
              $concatArrays: [
                {
                  $filter: {
                    input: {
                      $ifNull: ["$pushSubscriptions", []]
                    },
                    as: "savedSubscription",
                    cond: {
                      $ne: [
                        "$$savedSubscription.endpoint",
                        subscription.endpoint
                      ]
                    }
                  }
                },
                [newSubscription]
              ]
            }
          }
        }
      ],
      {
        updatePipeline: true
      }
    );

    if (updateResult.matchedCount === 0) {
      return res.status(403).json({
        success: false,
        message: "Only approved and verified volunteers can enable emergency notifications."
      });
    }

    return res.status(200).json({
      success: true,
      message: "Emergency notification subscription saved successfully."
    });

  } catch (error) {
    console.error("Save push subscription error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to save emergency notification subscription."
    });
  }
};

// REMOVE A VOLUNTEER'S BROWSER PUSH SUBSCRIPTION
const removePushSubscription = async (req, res) => {
  try {
    if (req.user.role !== "volunteer") {
      return res.status(403).json({
        success: false,
        message: "Volunteer access required."
      });
    }

    const { endpoint } = req.body;

    if (typeof endpoint !== "string" || !endpoint) {
      return res.status(400).json({
        success: false,
        message: "A valid subscription endpoint is required."
      });
    }

    const updateResult = await Responder.updateOne(
      {
        user: req.user.id
      },
      {
        $pull: {
          pushSubscriptions: {
            endpoint
          }
        }
      }
    );

    if (updateResult.matchedCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Volunteer profile not found."
      });
    }

    return res.status(200).json({
      success: true,
      message: "Emergency notification subscription removed."
    });

  } catch (error) {
    console.error("Remove push subscription error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to remove emergency notification subscription."
    });
  }
};

// WOMAN: GET NEARBY AVAILABLE VERIFIED VOLUNTEERS
const getNearbyResponders = async (req, res) => {
  try {
    if (req.user.role !== "woman") {
      return res.status(403).json({
        success: false,
        message: "Woman user access required."
      });
    }

    const latitude = Number(req.query.latitude);
    const longitude = Number(req.query.longitude);

    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid latitude and longitude are required."
      });
    }

    const freshnessCutoff = new Date(
      Date.now() - LOCATION_FRESHNESS_MINUTES * 60 * 1000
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
      "_id fullName responderType organizationName location locationUpdatedAt"
    );

    const nearbyResponders = responders
      .map((responder) => {
        const distance = calculateDistance(
          latitude,
          longitude,
          responder.location.latitude,
          responder.location.longitude
        );

        return {
          _id: responder._id,
          fullName: responder.fullName,
          responderType: responder.responderType,
          organizationName: responder.organizationName,
          location: responder.location,
          locationUpdatedAt: responder.locationUpdatedAt,
          distanceKm: Number(distance.toFixed(2))
        };
      })
      .filter((responder) => responder.distanceKm <= SEARCH_RADIUS_KM)
      .sort((a, b) => a.distanceKm - b.distanceKm);

    return res.status(200).json({
      success: true,
      count: nearbyResponders.length,
      radiusKm: SEARCH_RADIUS_KM,
      responders: nearbyResponders
    });

  } catch (error) {
    console.error("Get nearby responders error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch nearby support volunteers."
    });
  }
};

module.exports = {
  getMyResponderProfile,
  updateMyResponderProfile,
  updateAvailability,
  updateResponderLocation,
  getNearbyResponders,
  getPushPublicKey,
  savePushSubscription,
  removePushSubscription
};
