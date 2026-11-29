
const crypto = require("crypto");

const Contact = require("../models/Contact");
const User = require("../models/User");
const LocationSession = require("../models/LocationSession");
const LocationShareGrant = require("../models/LocationShareGrant");

const generateAccessToken = () => {
  return crypto.randomBytes(32).toString("hex");
};

const hashToken = (token) => {
  return crypto
    .createHash("sha256")
    .update(token)
    .digest("hex");
};

// CREATE TEMPORARY LOCATION ACCESS LINKS
const createLocationShareLinks = async (req, res) => {
  try {
    if (req.user.role !== "woman") {
      return res.status(403).json({
        success: false,
        message: "Only registered women users can share their personal location."
      });
    }

    const { sessionId } = req.params;

    const session = await LocationSession.findOne({
      _id: sessionId,
      user: req.user.id,
      isActive: true
    });

    if (!session) {
      return res.status(404).json({
        success: false,
        message: "Active location session not found."
      });
    }

    const contacts = await Contact.find({
      user: req.user.id
    });

    if (contacts.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please add an emergency contact first."
      });
    }

    const expiresAt = new Date(
      Date.now() + 2 * 60 * 60 * 1000
    );

    const shareLinks = [];

    for (const contact of contacts) {
      const accessToken = generateAccessToken();
      const tokenHash = hashToken(accessToken);

      await LocationShareGrant.updateMany(
        {
          session: session._id,
          contact: contact._id,
          revokedAt: null
        },
        {
          revokedAt: new Date()
        }
      );

      await LocationShareGrant.create({
        session: session._id,
        owner: req.user.id,
        contact: contact._id,
        contactName: contact.name,
        contactPhone: contact.phoneNumber,
        tokenHash,
        expiresAt
      });

      shareLinks.push({
        contactName: contact.name,
        contactPhone: contact.phoneNumber,
        accessToken,
        expiresAt
      });
    }

    return res.status(201).json({
      success: true,
      message: "Temporary location access links created successfully.",
      shareLinks
    });

  } catch (error) {
    console.error("Create location share links error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create location sharing links."
    });
  }
};

// VIEW LOCATION THROUGH A TEMPORARY ACCESS TOKEN
const getSharedLocation = async (req, res) => {
  try {
    res.set("Cache-Control", "no-store, private, max-age=0");
    res.set("Pragma", "no-cache");
    res.set("Referrer-Policy", "no-referrer");

    const { token } = req.params;

    if (
      typeof token !== "string" ||
      !/^[a-f0-9]{64}$/i.test(token)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid location access link."
      });
    }

    const tokenHash = hashToken(token);

    const grant = await LocationShareGrant.findOne({
      tokenHash,
      revokedAt: null,
      expiresAt: { $gt: new Date() }
    });

    if (!grant) {
      return res.status(403).json({
        success: false,
        message: "This location access link is invalid or has expired."
      });
    }

    const session = await LocationSession.findOne({
      _id: grant.session,
      user: grant.owner,
      isActive: true
    });

    if (!session) {
      return res.status(410).json({
        success: false,
        message: "This location sharing session has ended."
      });
    }

    const owner = await User.findOne({
      _id: grant.owner,
      role: "woman",
      isActive: true
    }).select("fullName");

    if (!owner) {
      return res.status(403).json({
        success: false,
        message: "Location access is no longer available."
      });
    }

    grant.lastAccessedAt = new Date();
    await grant.save();

    return res.status(200).json({
      success: true,
      message: "Shared location retrieved successfully.",
      location: {
        userName: owner.fullName,
        latitude: session.location.latitude,
        longitude: session.location.longitude,
        accuracy: session.location.accuracy,
        lastUpdated: session.lastUpdated,
        startedAt: session.startedAt
      },
      expiresAt: grant.expiresAt
    });

  } catch (error) {
    console.error("Get shared location error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve shared location."
    });
  }
};

module.exports = {
  createLocationShareLinks,
  getSharedLocation
};
