
const express = require("express");

const router = express.Router();

const {
    registerUser,
    loginUser,
    logoutUser,
    registerVolunteer,
    getMyProfile,
    updateMyProfile
} = require("../controllers/authController");

const { protect } = require("../middleware/authMiddleware");

// Women's registration
router.post("/register", registerUser);

// Volunteer registration
router.post("/register-volunteer", registerVolunteer);

// Login
router.post("/login", loginUser);

// Logout
router.post("/logout", protect, logoutUser);

// Logged-in woman's profile
router.get("/profile", protect, getMyProfile);
router.put("/profile", protect, updateMyProfile);

module.exports = router;
