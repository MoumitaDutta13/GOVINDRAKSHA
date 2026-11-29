
const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");

const {
  startLocationSession,
  updateLocation,
  stopLocationSession
} = require("../controllers/locationController");

// All location routes require authentication
router.use(protect);

// Start a location session
router.post("/start", startLocationSession);

// Update the location of an active session
router.put("/update/:sessionId", updateLocation);

// Stop an active location session
router.put("/stop/:sessionId", stopLocationSession);

module.exports = router;
