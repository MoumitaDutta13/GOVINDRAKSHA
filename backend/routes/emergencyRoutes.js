
const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");

const {
  createEmergencyIncident,
  cancelEmergencyIncident
} = require("../controllers/emergencyController");

// All emergency routes require authentication
router.use(protect);

// Create an emergency incident
router.post(
  "/create/:sessionId",
  createEmergencyIncident
);

// Cancel an emergency incident
router.put(
  "/cancel/:incidentId",
  cancelEmergencyIncident
);

module.exports = router;

