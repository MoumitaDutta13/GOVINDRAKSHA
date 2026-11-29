
const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");

const {
  getMyResponderProfile,
  updateAvailability
} = require("../controllers/responderController");

// All responder routes require authentication
router.use(protect);

// Get logged-in volunteer profile
router.get("/me", getMyResponderProfile);

// Update volunteer availability
router.put("/availability", updateAvailability);

module.exports = router;
