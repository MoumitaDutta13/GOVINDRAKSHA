
const express = require("express");

const router = express.Router();

const {
    registerUser,
    loginUser,
    registerVolunteer
} = require("../controllers/authController");

// Women's registration
router.post("/register", registerUser);

// Volunteer registration
router.post("/register-volunteer", registerVolunteer);

// Login
router.post("/login", loginUser);

module.exports = router;

