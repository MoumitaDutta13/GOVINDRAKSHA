
const token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjZiMDQyYTQyZGQxNWNhNTA1ZDBlYTJkOCIsInJvbGUiOiJ3b21hbiIsImlhdCI6MTc5NTUwMDE4MywiZXhwIjoxNzk1NTg2NTgzfQ.-dJX_wbaCNnlLyu9ChG5mibV2YGwXcZIW7aYqEm2Vwo";

const BASE_URL = "http://localhost:5000";

const headers = {
  "Content-Type": "application/json",
  Authorization: `Bearer ${token}`
};

async function testEmergencyIncident() {
  let sessionId = null;
  let incidentId = null;

  try {
    console.log("\n1. Starting test location session...");

    const startResponse = await fetch(
      `${BASE_URL}/api/location/start`,
      {
        method: "POST",
        headers,
        body: JSON.stringify({
          latitude: 23.095765,
          longitude: 88.086497,
          accuracy: 12
        })
      }
    );

    const startData = await startResponse.json();

    console.log("Status:", startResponse.status);
    console.log("Message:", startData.message);

    if (!startResponse.ok) {
      throw new Error(startData.message);
    }

    sessionId = startData.session._id;

    console.log("\n2. Creating test emergency incident...");

    const incidentResponse = await fetch(
      `${BASE_URL}/api/emergency/create/${sessionId}`,
      {
        method: "POST",
        headers
      }
    );

    const incidentData = await incidentResponse.json();

    console.log("Status:", incidentResponse.status);
    console.log("Message:", incidentData.message);

    if (!incidentResponse.ok) {
      throw new Error(incidentData.message);
    }

    incidentId = incidentData.incident.id;

    console.log(
      "Incident number:",
      incidentData.incident.incidentNumber
    );

    console.log(
      "Incident status:",
      incidentData.incident.status
    );

    console.log("\n3. Cancelling test emergency incident...");

    const cancelResponse = await fetch(
      `${BASE_URL}/api/emergency/cancel/${incidentId}`,
      {
        method: "PUT",
        headers
      }
    );

    const cancelData = await cancelResponse.json();

    console.log("Status:", cancelResponse.status);
    console.log("Message:", cancelData.message);

    if (!cancelResponse.ok) {
      throw new Error(cancelData.message);
    }

    console.log(
      "Final incident status:",
      cancelData.incident.status
    );

    // Cancellation also stops the location session.

  } catch (error) {
    console.error("\nTest failed:", error.message);

  } finally {
    // If incident creation failed, clean up the location session.
    if (sessionId && !incidentId) {
      console.log("\nCleaning up test location session...");

      try {
        const stopResponse = await fetch(
          `${BASE_URL}/api/location/stop/${sessionId}`,
          {
            method: "PUT",
            headers
          }
        );

        const stopData = await stopResponse.json();

        console.log("Cleanup status:", stopResponse.status);
        console.log("Cleanup message:", stopData.message);

      } catch (cleanupError) {
        console.error("Cleanup failed:", cleanupError.message);
      }
    }
  }
}

testEmergencyIncident();

