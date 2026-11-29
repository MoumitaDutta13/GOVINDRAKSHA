
const crypto = require("crypto");

const Contact = require("../models/Contact");
const LocationShareGrant = require("../models/LocationShareGrant");

// Generate a secure random access token
const generateAccessToken = () => {
  return crypto.randomBytes(32).toString("hex");
};

// Store only the hashed token in the database
const hashToken = (token) => {
  return crypto
    .createHash("sha256")
    .update(token)
    .digest("hex");
};

// Generate temporary location links for all emergency contacts
const generateLocationShareLinks = async (user, session) => {
  const contacts = await Contact.find({
    user: user._id
  });

  if (contacts.length === 0) {
    return [];
  }

  const expiresAt = new Date(
    Date.now() + 2 * 60 * 60 * 1000
  );

  const frontendUrl = (
    process.env.FRONTEND_URL || "http://localhost:5173"
  ).replace(/\/$/, "");

  const shareLinks = [];

  for (const contact of contacts) {
    const accessToken = generateAccessToken();
    const tokenHash = hashToken(accessToken);

    // Revoke any previous link for this contact and session
    await LocationShareGrant.updateMany(
      {
        session: session._id,
        owner: user._id,
        contact: contact._id,
        revokedAt: null
      },
      {
        $set: {
          revokedAt: new Date()
        }
      }
    );

    await LocationShareGrant.create({
      session: session._id,
      owner: user._id,
      contact: contact._id,
      contactName: contact.name,
      contactPhone: contact.phoneNumber,
      tokenHash,
      expiresAt
    });

    const shareUrl =
      `${frontendUrl}/shared-location/${accessToken}`;

    const message =
      `EMERGENCY ALERT: ${user.fullName} has activated SOS through GOVINDRAKSHA and may need immediate assistance. View her live location here: ${shareUrl}. Please contact her and help.`;

    shareLinks.push({
      contactName: contact.name,
      contactPhone: contact.phoneNumber,
      shareUrl,
      message,
      expiresAt
    });
  }

  return shareLinks;
};

module.exports = {
  generateLocationShareLinks
};
