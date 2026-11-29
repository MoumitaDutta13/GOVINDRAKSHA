
const token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjZiMDQyYTQyZGQxNWNhNTA1ZDBlYTJkOCIsInJvbGUiOiJ3b21hbiIsImlhdCI6MTc5NTUwMDE4MywiZXhwIjoxNzk1NTg2NTgzfQ.-dJX_wbaCNnlLyu9ChG5mibV2YGwXcZIW7aYqEm2Vwo";

const BASE_URL = "http://localhost:5000";

const headers = {
  "Content-Type": "application/json",
  Authorization: `Bearer ${token}`
};

async function testLocationSharing() {
  let sessionId = null;

  try {
    // 1. Start a temporary test location session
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
      throw new Error("Could not start test location session.");
    }

    sessionId = startData.session._id;

    // 2. Generate emergency contact access links
    console.log("\n2. Generating contact access links...");

    const shareResponse = await fetch(
      `${BASE_URL}/api/location-share/create/${sessionId}`,
      {
        method: "POST",
        headers
      }
    );

    const shareData = await shareResponse.json();

    console.log("Status:", shareResponse.status);
    console.log("Message:", shareData.message);

    if (!shareResponse.ok) {
      throw new Error(shareData.message);
    }

    console.log(
      "Number of links generated:",
      shareData.shareLinks.length
    );

    // 3. Test the first recipient link
    if (shareData.shareLinks.length > 0) {
      console.log("\n3. Testing recipient location access...");

      const accessToken = shareData.shareLinks[0].accessToken;

      const viewResponse = await fetch(
        `${BASE_URL}/api/location-share/view/${accessToken}`
      );

      const viewData = await viewResponse.json();

      console.log("Status:", viewResponse.status);
      console.log("Message:", viewData.message);

      if (viewResponse.ok) {
        console.log(
          "Recipient name:",
          shareData.shareLinks[0].contactName
        );

        console.log(
          "Location retrieved:",
          Boolean(viewData.location)
        );
      }
    }

    console.log("\nLocation-sharing API test completed.");

  } catch (error) {
    console.error("\nTest failed:", error.message);

  } finally {
    // 4. Stop the temporary test session
    if (sessionId) {
      console.log("\n4. Stopping test location session...");

      try {
        const stopResponse = await fetch(
          `${BASE_URL}/api/location/stop/${sessionId}`,
          {
            method: "PUT",
            headers
          }
        );

        const stopData = await stopResponse.json();

        console.log("Status:", stopResponse.status);
        console.log("Message:", stopData.message);

      } catch (error) {
        console.error("Could not stop test session:", error.message);
      }
    }
  }
}

testLocationSharing();
