
const express = require("express");
const router = express.Router();

const {
  protect,
  adminOnly
} = require("../middleware/authMiddleware");

const {
  getAllVolunteers,
  getPendingVolunteers,
  approveVolunteer,
  rejectVolunteer,
  getAllEmergencyIncidents,
  acknowledgeIncident,
  markIncidentResponding,
  resolveIncident
} = require("../controllers/adminController");

// All admin routes require authentication and admin authorization
router.use(protect, adminOnly);

// VOLUNTEER MANAGEMENT
router.get("/volunteers", getAllVolunteers);
router.get("/volunteers/pending", getPendingVolunteers);

router.put(
  "/volunteers/:responderId/approve",
  approveVolunteer
);

router.put(
  "/volunteers/:responderId/reject",
  rejectVolunteer
);

// EMERGENCY INCIDENT MONITORING
router.get("/incidents", getAllEmergencyIncidents);

// INCIDENT RESPONSE MANAGEMENT
router.put(
  "/incidents/:incidentId/acknowledge",
  acknowledgeIncident
);

router.put(
  "/incidents/:incidentId/respond",
  markIncidentResponding
);

router.put(
  "/incidents/:incidentId/resolve",
  resolveIncident
);

module.exports = router;
