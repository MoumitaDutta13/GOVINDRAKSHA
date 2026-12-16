const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
    {
        fullName: {
            type: String,
            required: true,
            trim: true
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },

        passwordHash: {
            type: String,
            required: true
        },

        phoneNumber: {
            type: String,
            required: true,
            trim: true
        },

        // Optional information the woman chooses to share for emergencies.
        emergencyNotes: {
            type: String,
            default: "",
            trim: true,
            maxlength: 1000
        },

        role: {
            type: String,
            enum: ["woman", "volunteer", "admin"],
            default: "woman"
        },

        isActive: {
            type: Boolean,
            default: true
        }
    },
    {
        timestamps: true
    }
);

const User = mongoose.model("User", userSchema);

module.exports = User;