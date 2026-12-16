const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");

const {
  getMyResponderProfile,
  updateMyResponderProfile,
  updateAvailability,
  updateResponderLocation,
  getNearbyResponders,
  getPushPublicKey,
  savePushSubscription,
  removePushSubscription
} = require("../controllers/responderController");

// All responder routes require authentication.
router.use(protect);

// Get and update the logged-in volunteer profile.
router.get("/me", getMyResponderProfile);
router.put("/profile", updateMyResponderProfile);

// Update volunteer availability.
router.put("/availability", updateAvailability);

// Update the volunteer's current GPS location.
router.put("/location", updateResponderLocation);

// Get the public VAPID key.
router.get("/push/public-key", getPushPublicKey);

// Save or update browser push subscription.
router.post("/push/subscribe", savePushSubscription);

// Remove browser push subscription.
router.delete("/push/subscribe", removePushSubscription);

// Women users: find nearby available verified volunteers.
router.get("/nearby", getNearbyResponders);

module.exports = router;