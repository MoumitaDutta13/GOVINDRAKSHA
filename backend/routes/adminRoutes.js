const express = require("express");
const router = express.Router();

const {
  protect,
  adminOnly
} = require("../middleware/authMiddleware");

const {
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
} = require("../controllers/adminController");

// All admin routes require authentication and admin authorization
router.use(protect, adminOnly);

// USER AND RESPONDER RECORD MANAGEMENT
router.get("/users", getManagedUsers);
router.patch("/users/:userId/status", updateManagedUserStatus);
router.get("/responders", getAllResponderRecords);

// VOLUNTEER MANAGEMENT
router.get("/volunteers", getAllVolunteers);
router.get("/volunteers/pending", getPendingVolunteers);

router.put("/volunteers/:responderId/approve", approveVolunteer);
router.put("/volunteers/:responderId/reject", rejectVolunteer);

// EMERGENCY INCIDENT MONITORING
router.get("/incidents", getAllEmergencyIncidents);

// INCIDENT RESPONSE MANAGEMENT
router.put("/incidents/:incidentId/acknowledge", acknowledgeIncident);
router.put("/incidents/:incidentId/respond", markIncidentResponding);
router.put("/incidents/:incidentId/resolve", resolveIncident);

// INCIDENT AND PERFORMANCE REPORTS
router.get("/reports/incidents", getIncidentReports);
router.get("/reports/performance", getPerformanceAnalytics);

module.exports = router;