
const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");

const {
  createLocationShareLinks,
  getSharedLocation
} = require("../controllers/locationShareController");

// Authenticated route: generate links for the logged-in user's contacts
router.post(
  "/create/:sessionId",
  protect,
  createLocationShareLinks
);

// Public route: recipient accesses location using a temporary token
router.get(
  "/view/:token",
  getSharedLocation
);

module.exports = router;
