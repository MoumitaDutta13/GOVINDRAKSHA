
const User = require("../models/User");
const Responder = require("../models/Responder");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// Generate JWT token
const generateToken = (user) => {
    return jwt.sign(
        {
            id: user._id,
            role: user.role
        },
        process.env.JWT_SECRET,
        {
            expiresIn: "1d"
        }
    );
};

// WOMEN'S USER REGISTRATION
const registerUser = async (req, res) => {
    try {
        const { fullName, email, password, phoneNumber } = req.body;

        if (!fullName || !email || !password || !phoneNumber) {
            return res.status(400).json({
                success: false,
                message: "Please fill in all required fields."
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 8 characters."
            });
        }

        const existingUser = await User.findOne({
            email: email.trim().toLowerCase()
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "An account with this email already exists."
            });
        }

        const passwordHash = await bcrypt.hash(password, 12);

        const user = await User.create({
            fullName,
            email,
            passwordHash,
            phoneNumber,
            role: "woman"
        });

        const token = generateToken(user);

        return res.status(201).json({
            success: true,
            message: "GOVINDRAKSHA account created successfully!",
            token,
            user: {
                id: user._id,
                fullName: user.fullName,
                email: user.email,
                phoneNumber: user.phoneNumber,
                role: user.role
            }
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "This email is already registered."
            });
        }

        console.error("Registration error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to create account. Please try again."
        });
    }
};


// VOLUNTEER REGISTRATION
const registerVolunteer = async (req, res) => {
    let createdUser = null;

    try {
        const {
            fullName,
            email,
            password,
            phoneNumber,
            organizationName
        } = req.body;

        if (!fullName || !email || !password || !phoneNumber) {
            return res.status(400).json({
                success: false,
                message: "Please fill in all required fields."
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 8 characters."
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "An account with this email already exists."
            });
        }

        const passwordHash = await bcrypt.hash(password, 12);

        createdUser = await User.create({
            fullName,
            email: normalizedEmail,
            passwordHash,
            phoneNumber,
            role: "volunteer"
        });

        const responder = await Responder.create({
            user: createdUser._id,
            fullName: createdUser.fullName,
            email: createdUser.email,
            phoneNumber: createdUser.phoneNumber,
            responderType: "volunteer",
            organizationName: organizationName || "",
            isVerified: false,
            isAvailable: false,
            verificationStatus: "pending"
        });

        const token = generateToken(createdUser);

        return res.status(201).json({
            success: true,
            message: "Volunteer registration submitted successfully. Your account is awaiting admin verification.",
            token,
            user: {
                id: createdUser._id,
                fullName: createdUser.fullName,
                email: createdUser.email,
                phoneNumber: createdUser.phoneNumber,
                role: createdUser.role
            },
            responder: {
                id: responder._id,
                verificationStatus: responder.verificationStatus,
                isVerified: responder.isVerified,
                isAvailable: responder.isAvailable
            }
        });

    } catch (error) {
        if (createdUser) {
            await User.deleteOne({
                _id: createdUser._id
            });
        }

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "This email or volunteer profile is already registered."
            });
        }

        console.error("Volunteer registration error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to complete volunteer registration."
        });
    }
};


// USER LOGIN
const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required."
            });
        }

        const user = await User.findOne({
            email: email.trim().toLowerCase()
        });

        if (!user || !user.isActive) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        const isPasswordCorrect = await bcrypt.compare(
            password,
            user.passwordHash
        );

        if (!isPasswordCorrect) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        // A volunteer must explicitly choose to become available
        // after every new login.
        if (user.role === "volunteer") {
            await Responder.updateOne(
                {
                    user: user._id
                },
                {
                    $set: {
                        isAvailable: false
                    }
                }
            );
        }

        const token = generateToken(user);

        return res.status(200).json({
            success: true,
            message: "Login successful!",
            token,
            user: {
                id: user._id,
                fullName: user.fullName,
                email: user.email,
                phoneNumber: user.phoneNumber,
                role: user.role
            }
        });

    } catch (error) {
        console.error("Login error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to log in. Please try again."
        });
    }
};


// USER LOGOUT
const logoutUser = async (req, res) => {
    try {
        // Only volunteer accounts have responder availability.
        // Logging out makes the volunteer unavailable.
        if (req.user.role === "volunteer") {
            await Responder.updateOne(
                {
                    user: req.user.id
                },
                {
                    $set: {
                        isAvailable: false
                    }
                }
            );
        }

        return res.status(200).json({
            success: true,
            message: "Logged out successfully."
        });

    } catch (error) {
        console.error("Logout error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to complete logout."
        });
    }
};


// GET THE LOGGED-IN WOMAN'S PROFILE
const getMyProfile = async (req, res) => {
    try {
        if (req.user.role !== "woman") {
            return res.status(403).json({
                success: false,
                message: "Woman-user access required."
            });
        }

        const user = await User.findById(req.user.id).select(
            "fullName email phoneNumber emergencyNotes role createdAt"
        );

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User profile not found."
            });
        }

        return res.status(200).json({
            success: true,
            user: {
                id: user._id,
                fullName: user.fullName,
                email: user.email,
                phoneNumber: user.phoneNumber,
                emergencyNotes: user.emergencyNotes || "",
                role: user.role,
                createdAt: user.createdAt
            }
        });
    } catch (error) {
        console.error("Get profile error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to load your profile. Please try again."
        });
    }
};


// UPDATE THE LOGGED-IN WOMAN'S PROFILE
const updateMyProfile = async (req, res) => {
    try {
        if (req.user.role !== "woman") {
            return res.status(403).json({
                success: false,
                message: "Woman-user access required."
            });
        }

        const { fullName, email, phoneNumber, emergencyNotes } = req.body;

        if (
            typeof fullName !== "string" ||
            typeof email !== "string" ||
            typeof phoneNumber !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Name, email address and phone number are required."
            });
        }

        const normalizedName = fullName.trim().replace(/\s+/g, " ");
        const normalizedEmail = email.trim().toLowerCase();
        const normalizedPhone = phoneNumber.trim();
        const normalizedNotes = typeof emergencyNotes === "string"
            ? emergencyNotes.trim()
            : "";

        if (normalizedName.length < 2 || normalizedName.length > 80) {
            return res.status(400).json({
                success: false,
                message: "Full name must contain between 2 and 80 characters."
            });
        }

        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(normalizedEmail) || normalizedEmail.length > 254) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid email address."
            });
        }

        const phoneDigits = normalizedPhone.replace(/[\s()+.-]/g, "");

        if (!/^\d{7,15}$/.test(phoneDigits)) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid phone number containing 7 to 15 digits."
            });
        }

        if (normalizedNotes.length > 1000) {
            return res.status(400).json({
                success: false,
                message: "Emergency notes must be 1000 characters or fewer."
            });
        }

        const existingEmailUser = await User.findOne({
            email: normalizedEmail,
            _id: { $ne: req.user.id }
        });

        if (existingEmailUser) {
            return res.status(409).json({
                success: false,
                message: "That email address is already registered to another account."
            });
        }

        const user = await User.findByIdAndUpdate(
            req.user.id,
            {
                $set: {
                    fullName: normalizedName,
                    email: normalizedEmail,
                    phoneNumber: normalizedPhone,
                    emergencyNotes: normalizedNotes
                }
            },
            {
                new: true,
                runValidators: true
            }
        ).select("fullName email phoneNumber emergencyNotes role createdAt");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User profile not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Your profile has been updated successfully.",
            user: {
                id: user._id,
                fullName: user.fullName,
                email: user.email,
                phoneNumber: user.phoneNumber,
                emergencyNotes: user.emergencyNotes || "",
                role: user.role,
                createdAt: user.createdAt
            }
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "That email address is already registered to another account."
            });
        }

        console.error("Update profile error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to update your profile. Please try again."
        });
    }
};


// EXPORT FUNCTIONS
module.exports = {
    registerUser,
    registerVolunteer,
    loginUser,
    logoutUser,
    getMyProfile,
    updateMyProfile
};
