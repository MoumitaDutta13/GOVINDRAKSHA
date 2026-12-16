
const crypto = require("crypto");

const Contact = require("../models/Contact");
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

// Get the correct frontend URL for temporary location links.
const getFrontendUrl = () => {
  const configuredUrl = (
    process.env.FRONTEND_URL || "https://localhost:5173"
  ).trim();

  let frontendUrl;

  try {
    frontendUrl = new URL(configuredUrl);
  } catch {
    throw new Error(
      "Invalid FRONTEND_URL. Please configure a valid frontend URL in backend/.env."
    );
  }

  if (!["http:", "https:"].includes(frontendUrl.protocol)) {
    throw new Error("FRONTEND_URL must use HTTP or HTTPS.");
  }

  // The Vite development server uses HTTPS.
  // Automatically correct the old localhost HTTP configuration.
  if (
    frontendUrl.protocol === "http:" &&
    ["localhost", "127.0.0.1"].includes(frontendUrl.hostname)
  ) {
    frontendUrl.protocol = "https:";
  }

  // Never generate emergency links pointing to localhost in production.
  if (
    process.env.NODE_ENV === "production" &&
    ["localhost", "127.0.0.1"].includes(frontendUrl.hostname)
  ) {
    throw new Error(
      "Production FRONTEND_URL must be a publicly accessible website address, not localhost."
    );
  }

  if (
    process.env.NODE_ENV === "production" &&
    frontendUrl.protocol !== "https:"
  ) {
    throw new Error(
      "Production emergency location links must use HTTPS."
    );
  }

  return frontendUrl.origin.replace(/\/+$/, "");
};

const generateLocationShareLinks = async (user, session) => {
  const contacts = await Contact.find({
    user: user._id
  });

  if (contacts.length === 0) {
    return [];
  }

  const frontendUrl = getFrontendUrl();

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
      `EMERGENCY ALERT: ${user.fullName} has activated SOS through GOVINDRAKSHA. ` +
      `View her live location here: ${shareUrl}. ` +
      `Please contact her and help.`;

    shareLinks.push({
      contactName: contact.name,
      contactPhone: contact.phoneNumber,
      accessToken,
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
