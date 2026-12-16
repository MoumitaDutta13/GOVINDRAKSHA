
const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");

const {
  createEmergencyIncident,
  getMyIncidentStatus,
  getMyIncidentHistory,
  cancelEmergencyIncident
} = require("../controllers/emergencyController");

const {
  getMyActiveIncident
} = require("../controllers/activeEmergencyController");

// All emergency routes require authentication.
router.use(protect);

// Check for an existing active incident.
router.get(
  "/active",
  getMyActiveIncident
);

// Get the logged-in woman's complete emergency history.
// Keep this BEFORE the dynamic /:incidentId route.
router.get(
  "/history",
  getMyIncidentHistory
);

// Create an emergency incident.
router.post(
  "/create/:sessionId",
  createEmergencyIncident
);

// Get the latest status of a specific incident.
router.get(
  "/:incidentId",
  getMyIncidentStatus
);

// Cancel an emergency incident.
router.put(
  "/cancel/:incidentId",
  cancelEmergencyIncident
);

module.exports = router;
