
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


// EXPORT FUNCTIONS
module.exports = {
    registerUser,
    registerVolunteer,
    loginUser
};
