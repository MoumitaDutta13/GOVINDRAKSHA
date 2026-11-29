
const Responder = require("../models/Responder");

// GET LOGGED-IN VOLUNTEER PROFILE
const getMyResponderProfile = async (req, res) => {
  try {
    if (req.user.role !== "volunteer") {
      return res.status(403).json({
        success: false,
        message: "Volunteer access required."
      });
    }

    const responder = await Responder.findOne({
      user: req.user.id
    }).populate("user", "fullName email phoneNumber role");

    if (!responder) {
      return res.status(404).json({
        success: false,
        message: "Volunteer profile not found."
      });
    }

    return res.status(200).json({
      success: true,
      responder
    });

  } catch (error) {
    console.error("Get responder profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load volunteer profile."
    });
  }
};


// UPDATE VOLUNTEER AVAILABILITY
const updateAvailability = async (req, res) => {
  try {
    if (req.user.role !== "volunteer") {
      return res.status(403).json({
        success: false,
        message: "Volunteer access required."
      });
    }

    const { isAvailable } = req.body;

    if (typeof isAvailable !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid availability value."
      });
    }

    const responder = await Responder.findOne({
      user: req.user.id
    });

    if (!responder) {
      return res.status(404).json({
        success: false,
        message: "Volunteer profile not found."
      });
    }

    // Only approved and verified volunteers can become available
    if (
      isAvailable &&
      (
        responder.verificationStatus !== "approved" ||
        responder.isVerified !== true
      )
    ) {
      return res.status(403).json({
        success: false,
        message: "Your volunteer account must be approved and verified before becoming available."
      });
    }

    responder.isAvailable = isAvailable;

    await responder.save();

    return res.status(200).json({
      success: true,
      message: isAvailable
        ? "You are now marked as available."
        : "You are now marked as unavailable.",
      isAvailable: responder.isAvailable
    });

  } catch (error) {
    console.error("Update volunteer availability error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update volunteer availability."
    });
  }
};


module.exports = {
  getMyResponderProfile,
  updateAvailability
};

