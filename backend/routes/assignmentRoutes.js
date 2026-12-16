
const express = require("express");
const router = express.Router();

const {
  protect,
  adminOnly
} = require("../middleware/authMiddleware");

const {
  getEligibleVolunteers,
  assignVolunteer,
  getIncidentAssignments,
  getMyAssignments,
  respondToAssignment,
  completeAssignment
} = require("../controllers/assignmentController");

// All assignment routes require login
router.use(protect);

// ADMIN ROUTES
router.get(
  "/incidents/:incidentId/eligible-volunteers",
  adminOnly,
  getEligibleVolunteers
);

router.post(
  "/incidents/:incidentId/assign",
  adminOnly,
  assignVolunteer
);

router.get(
  "/incidents/:incidentId",
  adminOnly,
  getIncidentAssignments
);

// VOLUNTEER ROUTES
router.get("/my", getMyAssignments);

router.put(
  "/:assignmentId/respond",
  respondToAssignment
);

router.put(
  "/:assignmentId/complete",
  completeAssignment
);

module.exports = router;
