
const express = require("express");
const router = express.Router();

const {
  protect,
  adminOnly
} = require("../middleware/authMiddleware");

const {
  getNearbySafetyResources,
  getAllSafetyResources,
  createSafetyResource,
  updateSafetyResource,
  updateSafetyResourceStatus
} = require("../controllers/safetyResourceController");

// All routes require authentication.
router.use(protect);

// ==========================================
// WOMAN: GET NEARBY VERIFIED SAFETY RESOURCES
// ==========================================

router.get(
  "/nearby",
  getNearbySafetyResources
);

// ==========================================
// ADMIN: GET ALL SAFETY RESOURCES
// ==========================================

router.get(
  "/",
  adminOnly,
  getAllSafetyResources
);

// ==========================================
// ADMIN: ADD A NEW SAFETY RESOURCE
// ==========================================

router.post(
  "/",
  adminOnly,
  createSafetyResource
);

// ==========================================
// ADMIN: EDIT RESOURCE DETAILS
// ==========================================

router.put(
  "/:resourceId",
  adminOnly,
  updateSafetyResource
);

// ==========================================
// ADMIN: VERIFY / ACTIVATE / DEACTIVATE
// ==========================================

router.patch(
  "/:resourceId/status",
  adminOnly,
  updateSafetyResourceStatus
);

module.exports = router;
