
const mongoose = require("mongoose");

const User = require("../models/User");
const Responder = require("../models/Responder");
const EmergencyIncident = require("../models/EmergencyIncident");
const IncidentAssignment = require("../models/IncidentAssignment");

// ==========================================
// SEARCH HELPER
// ==========================================
const escapeRegex = value => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};


// ==========================================
// GET ALL USERS
// Supports search, role, status and pagination
// ==========================================
const getAllUsers = async (req, res) => {
  try {
    const {
      search = "",
      role = "",
      status = "",
      page = "1",
      limit = "20"
    } = req.query;

    const currentPage = Math.max(1, parseInt(page, 10) || 1);
    const pageLimit = Math.min(
      100,
      Math.max(1, parseInt(limit, 10) || 20)
    );

    const filter = {
      role: { $in: ["woman", "volunteer"] }
    };

    if (role) {
      if (!["woman", "volunteer"].includes(role)) {
        return res.status(400).json({
          success: false,
          message: "Invalid user role filter."
        });
      }

      filter.role = role;
    }

    if (status) {
      if (!["active", "inactive"].includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid account status filter."
        });
      }

      filter.isActive = status === "active";
    }

    if (typeof search === "string" && search.trim()) {
      const searchRegex = new RegExp(
        escapeRegex(search.trim()),
        "i"
      );

      filter.$or = [
        { fullName: searchRegex },
        { email: searchRegex },
        { phoneNumber: searchRegex }
      ];
    }

    const [users, total] = await Promise.all([
      User.find(filter)
        .select(
          "fullName email phoneNumber role isActive createdAt updatedAt"
        )
        .sort({ createdAt: -1 })
        .skip((currentPage - 1) * pageLimit)
        .limit(pageLimit)
        .lean(),

      User.countDocuments(filter)
    ]);

    return res.status(200).json({
      success: true,
      count: users.length,
      total,
      page: currentPage,
      totalPages: Math.ceil(total / pageLimit),
      users
    });

  } catch (error) {
    console.error("Get all users error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve user accounts."
    });
  }
};


// ==========================================
// ACTIVATE OR DEACTIVATE A USER ACCOUNT
// ==========================================
const updateUserAccountStatus = async (req, res) => {
  try {
    const { userId } = req.params;
    const { isActive } = req.body;

    if (!mongoose.isValidObjectId(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID."
      });
    }

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be either true or false."
      });
    }

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User account not found."
      });
    }

    // Admin accounts cannot be managed through this endpoint.
    if (user.role === "admin") {
      return res.status(403).json({
        success: false,
        message: "Admin accounts cannot be managed here."
      });
    }

    if (!["woman", "volunteer"].includes(user.role)) {
      return res.status(400).json({
        success: false,
        message: "Unsupported user account type."
      });
    }

    if (user.isActive === isActive) {
      return res.status(200).json({
        success: true,
        message: `Account is already ${isActive ? "active" : "inactive"}.`,
        user: {
          id: user._id,
          fullName: user.fullName,
          email: user.email,
          role: user.role,
          isActive: user.isActive
        }
      });
    }

    // Do not deactivate a woman while she has an
    // unresolved emergency incident.
    if (!isActive && user.role === "woman") {
      const activeIncident = await EmergencyIncident.exists({
        user: user._id,
        status: {
          $in: ["active", "acknowledged", "responding"]
        }
      });

      if (activeIncident) {
        return res.status(409).json({
          success: false,
          message:
            "This account cannot be deactivated while an emergency incident is still active."
        });
      }
    }

    let responder = null;

    if (user.role === "volunteer") {
      responder = await Responder.findOne({
        user: user._id,
        responderType: "volunteer"
      });

      // Do not deactivate a volunteer who has an outstanding
      // offer or an assignment currently being handled.
      if (!isActive && responder) {
        const activeAssignment = await IncidentAssignment.exists({
          responder: responder._id,
          status: {
            $in: ["offered", "accepted", "responding"]
          }
        });

        if (activeAssignment) {
          return res.status(409).json({
            success: false,
            message:
              "This volunteer cannot be deactivated while an emergency offer or active assignment exists. Please handle the assignment first."
          });
        }
      }
    }

    user.isActive = isActive;
    await user.save();

    // A deactivated volunteer must not receive new offers.
    // Reactivation deliberately does not make the volunteer
    // available automatically.
    if (user.role === "volunteer" && responder && !isActive) {
      responder.isAvailable = false;
      await responder.save();
    }

    return res.status(200).json({
      success: true,
      message: `User account ${isActive ? "activated" : "deactivated"} successfully.`,
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        phoneNumber: user.phoneNumber,
        role: user.role,
        isActive: user.isActive
      },
      responder: responder
        ? {
            id: responder._id,
            isAvailable: responder.isAvailable
          }
        : null
    });

  } catch (error) {
    console.error("Update user account status error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update user account status."
    });
  }
};


// ==========================================
// GET EXISTING RESPONDER RECORDS
// Supports volunteers, rescue organizations
// and authorized officials.
// This endpoint does not create registrations.
// ==========================================
const getAllResponders = async (req, res) => {
  try {
    const {
      type = "",
      verificationStatus = "",
      search = "",
      page = "1",
      limit = "20"
    } = req.query;

    const currentPage = Math.max(1, parseInt(page, 10) || 1);
    const pageLimit = Math.min(
      100,
      Math.max(1, parseInt(limit, 10) || 20)
    );

    const allowedTypes = [
      "volunteer",
      "rescue_organization",
      "authorized_official"
    ];

    const allowedVerificationStatuses = [
      "pending",
      "approved",
      "rejected"
    ];

    const filter = {
      responderType: { $in: allowedTypes }
    };

    if (type) {
      if (!allowedTypes.includes(type)) {
        return res.status(400).json({
          success: false,
          message: "Invalid responder type filter."
        });
      }

      filter.responderType = type;
    }

    if (verificationStatus) {
      if (!allowedVerificationStatuses.includes(verificationStatus)) {
        return res.status(400).json({
          success: false,
          message: "Invalid verification status filter."
        });
      }

      filter.verificationStatus = verificationStatus;
    }

    if (typeof search === "string" && search.trim()) {
      const searchRegex = new RegExp(
        escapeRegex(search.trim()),
        "i"
      );

      filter.$or = [
        { fullName: searchRegex },
        { email: searchRegex },
        { phoneNumber: searchRegex },
        { organizationName: searchRegex }
      ];
    }

    const [responders, total] = await Promise.all([
      Responder.find(filter)
        .populate(
          "user",
          "fullName email phoneNumber role isActive"
        )
        .sort({ createdAt: -1 })
        .skip((currentPage - 1) * pageLimit)
        .limit(pageLimit)
        .lean(),

      Responder.countDocuments(filter)
    ]);

    return res.status(200).json({
      success: true,
      count: responders.length,
      total,
      page: currentPage,
      totalPages: Math.ceil(total / pageLimit),
      responders
    });

  } catch (error) {
    console.error("Get all responders error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve responder records."
    });
  }
};


module.exports = {
  getAllUsers,
  updateUserAccountStatus,
  getAllResponders
};
