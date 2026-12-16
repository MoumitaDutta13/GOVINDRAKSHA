require("dotenv").config();

const {
  notifyEmergencyContacts
} = require("./services/notificationService");

const runTest = async () => {
  try {
    console.log("Starting GOVINDRAKSHA WhatsApp test...");

    const result = await notifyEmergencyContacts({
      incidentNumber: "GOV-TEST-001",
      userName: "GOVINDRAKSHA TEST",

      shareLinks: [
        {
          contactName: "Test Contact",

          // Your own WhatsApp number
          contactPhone: "+918101213225",

          shareUrl: "https://example.com/test-location"
        }
      ]
    });

    console.log("\nNotification test result:");
    console.log(JSON.stringify(result, null, 2));

  } catch (error) {
    console.error("Test failed:", error.message);
  }
};

runTest();