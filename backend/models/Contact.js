
const mongoose = require("mongoose");

const contactSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },

    name: {
      type: String,
      required: true,
      trim: true
    },

    phoneNumber: {
      type: String,
      required: true,
      trim: true
    },

    relationship: {
      type: String,
      trim: true,
      default: "Other"
    }
  },
  {
    timestamps: true
  }
);

// Prevent the same phone number being saved twice
// for the same user.
contactSchema.index(
  { user: 1, phoneNumber: 1 },
  { unique: true }
);

const Contact = mongoose.model("Contact", contactSchema);

module.exports = Contact;
