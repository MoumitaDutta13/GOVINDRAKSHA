const mongoose = require("mongoose");

const responderSchema = new mongoose.Schema(
  {
    // Link responder profile to a registered user account
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true
    },

    fullName: {
      type: String,
      required: true,
      trim: true
    },

    phoneNumber: {
      type: String,
      required: true,
      trim: true
    },

    email: {
      type: String,
      lowercase: true,
      trim: true,
      default: ""
    },

    // Optional volunteer profile photo stored as a validated small image data URL.
    profilePhoto: {
      type: String,
      default: "",
      maxlength: 1500000
    },

    responderType: {
      type: String,
      enum: [
        "volunteer",
        "rescue_organization",
        "authorized_official"
      ],
      required: true
    },

    organizationName: {
      type: String,
      trim: true,
      default: ""
    },

    location: {
      latitude: {
        type: Number,
        default: null
      },
      longitude: {
        type: Number,
        default: null
      },
      accuracy: {
        type: Number,
        default: null
      }
    },

    // Updated whenever the volunteer shares a new location.
    // Used to avoid matching volunteers with stale location data.
    locationUpdatedAt: {
      type: Date,
      default: null
    },

    isVerified: {
      type: Boolean,
      default: false
    },

    isAvailable: {
      type: Boolean,
      default: false
    },

    verificationStatus: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending"
    },

    verifiedAt: {
      type: Date,
      default: null
    },

    // Browser push notification subscriptions
    pushSubscriptions: {
      type: [
        new mongoose.Schema(
          {
            endpoint: {
              type: String,
              required: true
            },
            expirationTime: {
              type: Number,
              default: null
            },
            keys: {
              p256dh: {
                type: String,
                required: true
              },
              auth: {
                type: String,
                required: true
              }
            }
          },
          { _id: false }
        )
      ],
      default: []
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("Responder", responderSchema);