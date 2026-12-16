
const twilio = require("twilio");

let twilioClient = null;

const getTwilioClient = () => {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;

  if (!accountSid || !authToken) {
    return null;
  }

  if (!twilioClient) {
    twilioClient = twilio(accountSid, authToken);
  }

  return twilioClient;
};

// Convert saved numbers to international format.
// Indian 10-digit numbers are treated as +91 numbers.
const normalizePhoneNumber = (phone) => {
  if (!phone) return null;

  let cleaned = String(phone).trim().replace(/[^\d+]/g, "");

  if (cleaned.startsWith("+")) {
    return cleaned;
  }

  cleaned = cleaned.replace(/\D/g, "");

  if (cleaned.length === 10) {
    return `+91${cleaned}`;
  }

  if (cleaned.length === 12 && cleaned.startsWith("91")) {
    return `+${cleaned}`;
  }

  return null;
};

const sendSMS = async (to, body) => {
  const client = getTwilioClient();
  const from = process.env.TWILIO_SMS_FROM;

  if (!client || !from) {
    return {
      channel: "sms",
      status: "skipped",
      reason: "Twilio SMS credentials or sender number are not configured."
    };
  }

  const destination = normalizePhoneNumber(to);

  if (!destination) {
    return {
      channel: "sms",
      status: "skipped",
      reason: "Invalid recipient phone number."
    };
  }

  try {
    const result = await client.messages.create({
      body,
      from,
      to: destination
    });

    return {
      channel: "sms",
      status: "submitted",
      messageSid: result.sid
    };
  } catch (error) {
    console.error("Twilio SMS error:", error.message);

    return {
      channel: "sms",
      status: "failed",
      reason: error.message
    };
  }
};

const sendWhatsApp = async (to, body) => {
  const client = getTwilioClient();
  const from = process.env.TWILIO_WHATSAPP_FROM;

  if (!client || !from) {
    return {
      channel: "whatsapp",
      status: "skipped",
      reason: "Twilio WhatsApp credentials or sender are not configured."
    };
  }

  const destination = normalizePhoneNumber(to);

  if (!destination) {
    return {
      channel: "whatsapp",
      status: "skipped",
      reason: "Invalid recipient phone number."
    };
  }

  try {
    const messageOptions = {
      from: from.startsWith("whatsapp:")
        ? from
        : `whatsapp:${from}`,

      to: `whatsapp:${destination}`
    };

    // Production: use an approved WhatsApp template when configured.
    if (process.env.TWILIO_WHATSAPP_CONTENT_SID) {
      messageOptions.contentSid =
        process.env.TWILIO_WHATSAPP_CONTENT_SID;

      if (process.env.TWILIO_WHATSAPP_CONTENT_VARIABLES) {
        messageOptions.contentVariables =
          process.env.TWILIO_WHATSAPP_CONTENT_VARIABLES;
      }
    } else {
      // Free-form messages require an open 24-hour WhatsApp session.
      messageOptions.body = body;
    }

    const result = await client.messages.create(messageOptions);

    return {
      channel: "whatsapp",
      status: "submitted",
      messageSid: result.sid
    };
  } catch (error) {
    console.error("Twilio WhatsApp error:", error.message);

    return {
      channel: "whatsapp",
      status: "failed",
      reason: error.message
    };
  }
};

// Send both channels to one recipient.
// A failure on one channel does not prevent trying the other.
const sendBothChannels = async (phoneNumber, message) => {
  const results = await Promise.all([
    sendSMS(phoneNumber, message),
    sendWhatsApp(phoneNumber, message)
  ]);

  return results;
};

// Notify all saved emergency contacts.
const notifyEmergencyContacts = async ({
  shareLinks,
  incidentNumber,
  userName
}) => {
  const results = [];

  for (const contact of shareLinks || []) {
    const message =
      `GOVINDRAKSHA EMERGENCY ALERT\n` +
      `${userName || "A user"} has activated SOS.\n` +
      `Incident: ${incidentNumber}\n` +
      `Please contact her and help if safe to do so.\n` +
      `Live location: ${contact.shareUrl}\n` +
      `This temporary link expires in 2 hours.`;

    const channelResults = await sendBothChannels(
      contact.contactPhone,
      message
    );

    results.push({
      contactName: contact.contactName,
      phoneNumber: contact.contactPhone,
      channels: channelResults
    });
  }

  return results;
};

// Notify volunteers who received an assignment offer.
const notifyVolunteers = async ({
  responders,
  incidentNumber,
  latitude,
  longitude
}) => {
  const results = [];

  const mapUrl =
    `https://www.google.com/maps?q=${latitude},${longitude}`;

  for (const responder of responders || []) {
    if (!responder.phoneNumber) continue;

    const message =
      `GOVINDRAKSHA VOLUNTEER ALERT\n` +
      `A nearby emergency assistance request is available.\n` +
      `Incident: ${incidentNumber}\n` +
      `Location: ${mapUrl}\n` +
      `Please open your GOVINDRAKSHA volunteer dashboard to review and accept or decline the offer.\n` +
      `An offer does not mean you have been assigned.`;

    const channelResults = await sendBothChannels(
      responder.phoneNumber,
      message
    );

    results.push({
      responderName: responder.fullName,
      phoneNumber: responder.phoneNumber,
      channels: channelResults
    });
  }

  return results;
};

module.exports = {
  notifyEmergencyContacts,
  notifyVolunteers
};
