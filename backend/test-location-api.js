
const BASE_URL = "http://localhost:5000";

// Paste your actual login token here, locally.
const TOKEN = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjZiMDQyYTQyZGQxNWNhNTA1ZDBlYTJkOCIsInJvbGUiOiJ3b21hbiIsImlhdCI6MTc5NTQzNjA2MiwiZXhwIjoxNzk1NTIyNDYyfQ.vQ3AVS7_PesmMQ-zNLzNC2Ks1rFZWSjzv9s5JA6QDD4";

const testLocationAPI = async () => {
  console.log("\nGOVINDRAKSHA Location API Test\n");

  if (
    !TOKEN ||
    TOKEN === "PASTE_YOUR_EXISTING_TOKEN_HERE"
  ) {
    console.log("Please add your login token first.");
    return;
  }

  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${TOKEN}`
  };

  try {
    // 1. START LOCATION SESSION
    console.log("1. Starting location session...");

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

    if (!startResponse.ok || !startData.session?._id) {
      console.log("Location session could not be started.");
      return;
    }

    const sessionId = startData.session._id;

    console.log("Location session started successfully!");

    // 2. UPDATE LOCATION
    console.log("\n2. Updating location...");

    const updateResponse = await fetch(
      `${BASE_URL}/api/location/update/${sessionId}`,
      {
        method: "PUT",
        headers,
        body: JSON.stringify({
          latitude: 23.095800,
          longitude: 88.086550,
          accuracy: 10
        })
      }
    );

    const updateData = await updateResponse.json();

    console.log("Status:", updateResponse.status);
    console.log("Message:", updateData.message);

    if (!updateResponse.ok) {
      console.log("Location update failed. Stopping test.");
      return;
    }

    console.log("Location updated successfully!");

    // 3. STOP LOCATION SESSION
    console.log("\n3. Stopping location session...");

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

    if (!stopResponse.ok) {
      console.log("Location session could not be stopped.");
      return;
    }

    console.log("\nAll three API operations completed successfully!");

  } catch (error) {
    console.error("\nAPI Test Failed:", error.message);
  }
};

testLocationAPI();


