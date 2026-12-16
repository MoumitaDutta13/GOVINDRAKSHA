
import { useCallback, useEffect, useState } from "react";
import {
  Clock,
  CheckCircle,
  XCircle,
  RefreshCw,
  LogOut,
  AlertTriangle,
  Power,
  LoaderCircle,
  MapPin,
  Headset,
  Mail,
  ArrowUpRight
} from "lucide-react";

import BrandHeader from "../components/BrandHeader";

const API_URL = "";
const LOCATION_HEARTBEAT_INTERVAL = 30000;

// Shared visual style for all dashboard cards and panels.
const dashboardCardClass =
  "bg-gradient-to-br from-white via-white to-[#fff5f2] border border-[#e7c3c8] rounded-2xl shadow-[0_8px_24px_rgba(91,9,32,0.10)]";

const urlBase64ToUint8Array = (base64String) => {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, "+")
    .replace(/_/g, "/");

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let index = 0; index < rawData.length; index += 1) {
    outputArray[index] = rawData.charCodeAt(index);
  }

  return outputArray;
};

function VolunteerDashboard() {
  const token = localStorage.getItem("token");

  const [profile, setProfile] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshingAssignments, setRefreshingAssignments] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [actionId, setActionId] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [locationStatus, setLocationStatus] = useState("");
  const [pushEnabled, setPushEnabled] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);

  const headers = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json"
  };

  // Load volunteer profile and assignments
  const loadDashboard = useCallback(async () => {
    if (!token) {
      window.location.href = "/login";
      return;
    }

    try {
      setError("");

      const [profileResponse, assignmentResponse] = await Promise.all([
        fetch(`${API_URL}/api/responder/me`, { headers }),
        fetch(`${API_URL}/api/assignments/my`, { headers })
      ]);

      const profileData = await profileResponse.json();
      const assignmentData = await assignmentResponse.json();

      if (!profileResponse.ok) {
        throw new Error(
          profileData.message || "Unable to load volunteer profile."
        );
      }

      if (!assignmentResponse.ok) {
        throw new Error(
          assignmentData.message || "Unable to load assignments."
        );
      }

      setProfile(profileData.responder);
      setAssignments(assignmentData.assignments || []);

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  // Refresh only the assignment list from the New Assignment Requests section.
  const refreshAssignments = useCallback(async () => {
    if (!token) {
      window.location.href = "/login";
      return;
    }

    try {
      setRefreshingAssignments(true);
      setError("");

      const response = await fetch(`${API_URL}/api/assignments/my`, {
        headers
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to refresh assignments.");
      }

      setAssignments(data.assignments || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setRefreshingAssignments(false);
    }
  }, [token]);

  // Load dashboard and refresh assignments every 15 seconds
  useEffect(() => {
    loadDashboard();

    const interval = setInterval(loadDashboard, 15000);

    return () => clearInterval(interval);
  }, [loadDashboard]);

  // Register the service worker and restore an existing push subscription.
  // This does not ask for notification permission automatically.
  useEffect(() => {
    if (!token || !("serviceWorker" in navigator)) {
      return;
    }

    let isMounted = true;

    const restorePushSubscription = async () => {
      try {
        const registration = await navigator.serviceWorker.register(
          "/govindraksha-sw.js"
        );

        if (
          typeof Notification === "undefined" ||
          Notification.permission !== "granted"
        ) {
          return;
        }

        const subscription = await registration.pushManager.getSubscription();

        if (!subscription) {
          return;
        }

        const response = await fetch(
          `${API_URL}/api/responder/push/subscribe`,
          {
            method: "POST",
            headers,
            body: JSON.stringify({
              subscription: subscription.toJSON()
            })
          }
        );

        if (response.ok && isMounted) {
          setPushEnabled(true);
        }
      } catch (pushError) {
        console.error(
          "Unable to restore volunteer push subscription:",
          pushError
        );
      }
    };

    restorePushSubscription();

    return () => {
      isMounted = false;
    };
  }, [token]);

  // Enable browser push notifications after an explicit volunteer action.
  const enablePushNotifications = async () => {
    try {
      setPushBusy(true);
      setMessage("");
      setError("");

      if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
        throw new Error(
          "This browser does not support background push notifications. Please use an up-to-date Chrome, Edge or supported mobile browser."
        );
      }

      if (typeof Notification === "undefined") {
        throw new Error("Browser notifications are not supported.");
      }

      const permission = Notification.permission === "granted"
        ? "granted"
        : await Notification.requestPermission();

      if (permission !== "granted") {
        throw new Error(
          "Notification permission was not granted. Enable notifications in your browser settings to receive emergency alerts when the dashboard is closed."
        );
      }

      const registration = await navigator.serviceWorker.register(
        "/govindraksha-sw.js"
      );

      const keyResponse = await fetch(
        `${API_URL}/api/responder/push/public-key`,
        { headers }
      );

      const keyData = await keyResponse.json();

      if (!keyResponse.ok || !keyData.publicKey) {
        throw new Error(
          keyData.message || "Push notifications are not configured on the server."
        );
      }

      let subscription = await registration.pushManager.getSubscription();

      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(keyData.publicKey)
        });
      }

      const saveResponse = await fetch(
        `${API_URL}/api/responder/push/subscribe`,
        {
          method: "POST",
          headers,
          body: JSON.stringify({
            subscription: subscription.toJSON()
          })
        }
      );

      const saveData = await saveResponse.json();

      if (!saveResponse.ok) {
        throw new Error(
          saveData.message || "Unable to save notification settings."
        );
      }

      setPushEnabled(true);
      return true;
    } catch (pushError) {
      setError(pushError.message);
      return false;
    } finally {
      setPushBusy(false);
    }
  };

  // Get the current GPS position
  const getCurrentPosition = () => {
    return new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(
        resolve,
        reject,
        {
          enableHighAccuracy: true,
          maximumAge: 0,
          timeout: 20000
        }
      );
    });
  };

  // Continuously update volunteer location while available
  useEffect(() => {
    if (!profile?.isAvailable || !token) {
      setLocationStatus("");
      return;
    }

    if (!navigator.geolocation) {
      setLocationStatus(
        "Location is not supported by this browser."
      );
      return;
    }

    let isMounted = true;
    let heartbeatTimer = null;
    let isRunning = false;

    const sendCurrentLocation = async () => {
      if (!isMounted || isRunning) {
        return;
      }

      isRunning = true;

      try {
        setLocationStatus("Getting your current location...");

        const position = await getCurrentPosition();

        if (!isMounted) return;

        setLocationStatus("Sending your location...");

        const response = await fetch(
          `${API_URL}/api/responder/location`,
          {
            method: "PUT",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
              accuracy: position.coords.accuracy
            })
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Unable to update volunteer location."
          );
        }

        if (isMounted) {
          setLocationStatus(
            `Your location is being shared. Last updated: ${new Date(
              data.locationUpdatedAt
            ).toLocaleTimeString()}`
          );
        }

      } catch (err) {
        if (!isMounted) return;

        let errorMessage = err.message;

        if (err.code === 1) {
          errorMessage =
            "Location permission denied. Please allow location access.";
        } else if (err.code === 2) {
          errorMessage =
            "Your current location is unavailable. Please try again.";
        } else if (err.code === 3) {
          errorMessage =
            "Location request timed out. Please try again.";
        }

        setLocationStatus(errorMessage);

        console.error("Volunteer location heartbeat error:", err);

      } finally {
        isRunning = false;

        if (isMounted) {
          heartbeatTimer = setTimeout(
            sendCurrentLocation,
            LOCATION_HEARTBEAT_INTERVAL
          );
        }
      }
    };

    sendCurrentLocation();

    const handleVisibilityChange = () => {
      if (!document.hidden && isMounted) {
        if (heartbeatTimer) {
          clearTimeout(heartbeatTimer);
        }

        loadDashboard();
        sendCurrentLocation();
      }
    };

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    return () => {
      isMounted = false;

      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );

      if (heartbeatTimer) {
        clearTimeout(heartbeatTimer);
      }
    };

  }, [profile?.isAvailable, token, loadDashboard]);

  // Go Online only after browser emergency notifications are enabled.
  const toggleAvailability = async () => {
    if (!profile) return;

    if (!profile.isAvailable && !pushEnabled) {
      const shouldEnableNotifications = window.confirm(
        "Emergency notifications are required before you can go online.\n\n" +
        "When your browser asks, choose Allow so you can receive emergency alerts even when the dashboard is closed.\n\n" +
        "If you do not enable notifications, you will remain Offline.\n\n" +
        "Continue to enable emergency notifications?"
      );

      if (!shouldEnableNotifications) {
        return;
      }

      const notificationsEnabled = await enablePushNotifications();

      if (!notificationsEnabled) {
        return;
      }
    }

    try {
      setUpdating(true);
      setMessage("");
      setError("");

      const response = await fetch(
        `${API_URL}/api/responder/availability`,
        {
          method: "PUT",
          headers,
          body: JSON.stringify({
            isAvailable: !profile.isAvailable
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to update availability."
        );
      }

      setProfile((previous) => ({
        ...previous,
        isAvailable:
          data.responder?.isAvailable ?? !previous.isAvailable
      }));

      setMessage(
        !profile.isAvailable
          ? "Emergency notifications are enabled. You are now Online and available for emergency assistance."
          : "You are now Offline and will not receive new volunteer assignments."
      );

    } catch (err) {
      setError(err.message);
    } finally {
      setUpdating(false);
    }
  };

  // Accept or decline an assignment
  const respondToAssignment = async (assignmentId, decision) => {
    const action =
      decision === "accept"
        ? "accept this assignment"
        : "decline this assignment";

    if (!window.confirm(`Are you sure you want to ${action}?`)) {
      return;
    }

    try {
      setActionId(assignmentId);
      setMessage("");
      setError("");

      const response = await fetch(
        `${API_URL}/api/assignments/${assignmentId}/respond`,
        {
          method: "PUT",
          headers,
          body: JSON.stringify({ decision })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to respond to assignment."
        );
      }

      setMessage(
        data.message || `Assignment ${decision}ed successfully.`
      );

      await loadDashboard();

    } catch (err) {
      setError(err.message);

      // Refresh immediately after a failed acceptance.
      // Another volunteer may have claimed this incident.
      await loadDashboard();
    } finally {
      setActionId(null);
    }
  };

  // Complete an accepted/responding assignment.
  // The backend must also resolve the incident and release the volunteer.
  const completeAssignment = async (assignmentId) => {
    const shouldComplete = window.confirm(
      "Are you sure you want to complete this emergency assignment?\n\n" +
      "The incident will be marked as resolved, and you will become available for another emergency."
    );

    if (!shouldComplete) {
      return;
    }

    try {
      setActionId(assignmentId);
      setMessage("");
      setError("");

      const response = await fetch(
        `${API_URL}/api/assignments/${assignmentId}/complete`,
        {
          method: "PUT",
          headers
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to complete this assignment."
        );
      }

      setMessage(
        data.message ||
        "Assignment completed successfully. The incident has been marked as resolved."
      );

      await loadDashboard();

    } catch (err) {
      setError(err.message);
    } finally {
      setActionId(null);
    }
  };

  // Logout
  const logout = async () => {
    try {
      await fetch(`${API_URL}/api/auth/logout`, {
        method: "POST",
        headers
      });

    } catch (err) {
      console.error("Volunteer logout request error:", err);

    } finally {
      localStorage.removeItem("token");
      localStorage.removeItem("user");

      window.location.href = "/login";
    }
  };

  // Check whether an assignment is still actionable.
  // An incident claimed by another volunteer must not remain actionable,
  // even if an old assignment record still has status "offered".
  const isOfferClaimedByAnotherVolunteer = (item) => {
    const assignedResponder = item.incident?.assignedResponder;

    if (!assignedResponder || !profile?._id) {
      return false;
    }

    const assignedResponderId =
      typeof assignedResponder === "object"
        ? assignedResponder._id?.toString()
        : assignedResponder.toString();

    return assignedResponderId !== profile._id.toString();
  };

  // Assignment counts
  const pendingAssignments = assignments.filter(
    (item) =>
      item.status === "offered" &&
      item.incident?.status !== "resolved" &&
      item.incident?.status !== "cancelled" &&
      !isOfferClaimedByAnotherVolunteer(item)
  );

  const acceptedAssignments = assignments.filter(
    (item) => ["accepted", "responding"].includes(item.status)
  );

  const locationAgeMinutes = profile?.locationUpdatedAt
    ? Math.max(
        0,
        Math.floor(
          (Date.now() - new Date(profile.locationUpdatedAt).getTime()) / 60000
        )
      )
    : null;

  // Loading screen
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#fffaf7]">
        <LoaderCircle
          className="animate-spin text-[#7b1835]"
          size={36}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fffaf7] text-[#3f1724] overflow-x-hidden">

      {/* Header */}
      <header className="bg-[#5b0920] text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-10 py-4 flex justify-between items-center gap-4">

          <div className="flex items-center gap-3 min-w-0">
            <BrandHeader dark compact />

            <span className="hidden sm:block text-xs text-pink-100 border-l border-white/30 pl-3">
              Volunteer Dashboard
            </span>
          </div>

          {/* Plain text navigation links */}
          <nav className="flex items-center justify-end gap-5 sm:gap-7 flex-wrap">

            <a
              href="/volunteer/profile"
              className="text-sm sm:text-base font-semibold text-white hover:text-[#f2dba8] transition whitespace-nowrap"
            >
              My Profile
            </a>

            <a
              href="#support"
              className="text-sm sm:text-base font-semibold text-white hover:text-[#f2dba8] transition whitespace-nowrap"
            >
              Help & Support
            </a>

            {/* Logout retains its existing button style */}
            <button
              onClick={logout}
              className="flex items-center gap-2 bg-white/10 hover:bg-white/20 px-3 py-2 rounded-lg text-sm shrink-0 transition"
            >
              <LogOut size={17} />
              Logout
            </button>

          </nav>

        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 md:px-10 py-8">

        {/* Welcome section */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">

          <div>
            <h2 className="text-2xl sm:text-3xl font-bold">
              Welcome, {profile?.fullName || "Volunteer"}
            </h2>

            <p className="text-sm text-gray-500 mt-1">
              Your support can make a difference.
            </p>
          </div>

          <button
            onClick={loadDashboard}
            className="flex items-center justify-center gap-2 border border-[#e5c9c5] px-4 py-2 rounded-xl hover:bg-[#f8eeeb]"
          >
            <RefreshCw size={16} />
            Refresh
          </button>

        </div>

        {/* Success message */}
        {message && (
          <div className="mb-5 p-3 rounded-xl bg-green-50 text-green-800 text-sm">
            {message}
          </div>
        )}

        {/* Error message */}
        {error && (
          <div className="mb-5 p-3 rounded-xl bg-red-50 text-red-700 text-sm">
            {error}
          </div>
        )}

        {/* Dashboard statistics */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">

          <div className={`${dashboardCardClass} p-5`}>
            <p className="text-sm font-medium text-gray-600">
              Pending Requests
            </p>

            <h3 className="text-3xl font-bold mt-2 text-[#5b0920]">
              {pendingAssignments.length}
            </h3>
          </div>

          <div className={`${dashboardCardClass} p-5`}>
            <p className="text-sm font-medium text-gray-600">
              Accepted Requests
            </p>

            <h3 className="text-3xl font-bold mt-2 text-[#5b0920]">
              {acceptedAssignments.length}
            </h3>
          </div>

          <div className={`${dashboardCardClass} p-5`}>
            <p className="text-sm font-medium text-gray-600">
              Total Assignments
            </p>

            <h3 className="text-3xl font-bold mt-2 text-[#5b0920]">
              {assignments.length}
            </h3>
          </div>

        </section>

        {/* Volunteer availability */}
        <section className={`${dashboardCardClass} p-5 sm:p-6 mb-8`}>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">

            <div>
              <h3 className="font-bold text-lg flex items-center gap-2 text-[#5b0920]">
                <Power size={20} />
                Volunteer Availability
              </h3>

              <p className="text-sm text-gray-600 mt-1">
                Control whether administrators can assign new requests to you.
              </p>

              <p className="text-sm mt-3">
                Verification:{" "}
                <span className="font-semibold capitalize">
                  {profile?.verificationStatus || "Unknown"}
                </span>
              </p>
            </div>

            <div className="flex items-center gap-3">

              <span
                className={`text-sm font-semibold ${
                  profile?.isAvailable
                    ? "text-green-700"
                    : "text-gray-500"
                }`}
              >
                {profile?.isAvailable ? "Available" : "Unavailable"}
              </span>

              <button
                onClick={toggleAvailability}
                disabled={
                  updating ||
                  pushBusy ||
                  !profile?.isVerified ||
                  profile?.verificationStatus !== "approved"
                }
                className={`px-5 py-3 rounded-xl font-semibold text-white disabled:opacity-50 ${
                  profile?.isAvailable
                    ? "bg-gray-600 hover:bg-gray-700"
                    : "bg-[#7b1835] hover:bg-[#5b0920]"
                }`}
              >
                {updating || pushBusy
                  ? pushBusy
                    ? "Enabling notifications..."
                    : "Updating..."
                  : profile?.isAvailable
                    ? "Go Offline"
                    : "Go Online"}
              </button>

            </div>

          </div>

          {!profile?.isVerified && (
            <p className="mt-4 text-sm text-amber-700 bg-amber-50 p-3 rounded-lg">
              Your account must be verified and approved before you can receive assignments.
            </p>
          )}

          {/* Location status */}
          {profile?.isAvailable && (
            <div className="mt-4 flex items-start gap-2 text-sm bg-blue-50 text-blue-800 p-3 rounded-lg">
              <MapPin size={18} className="shrink-0 mt-0.5" />
              <span>
                {locationStatus || "Waiting for your location..."}
                <span className="block mt-1 text-xs">
                  {locationAgeMinutes === null
                    ? "No location has been recorded yet."
                    : locationAgeMinutes <= 2
                      ? `Last saved location is fresh (${locationAgeMinutes} min ago).`
                      : locationAgeMinutes <= 10
                        ? `Last saved location is recent but may be outdated (${locationAgeMinutes} min ago).`
                        : `Last saved location is stale (${locationAgeMinutes} min ago). New emergency matching will not use it.`}
                </span>
              </span>
            </div>
          )}

        </section>

        {/* New assignment requests */}
        <section id="new-assignment-requests" className="mb-8 scroll-mt-28">

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
            <h3 className="text-xl font-bold text-[#5b0920]">
              New Assignment Requests
            </h3>

            <button
              type="button"
              onClick={refreshAssignments}
              disabled={refreshingAssignments}
              className="inline-flex items-center justify-center gap-2 border border-[#e5c9c5] bg-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-[#f8eeeb] disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <RefreshCw
                size={16}
                className={refreshingAssignments ? "animate-spin" : ""}
              />
              {refreshingAssignments ? "Refreshing..." : "Refresh Requests"}
            </button>
          </div>

          {pendingAssignments.length === 0 ? (

            <div className={`${dashboardCardClass} p-8 text-center`}>

              <AlertTriangle
                className="mx-auto text-[#9b6575] mb-3"
                size={30}
              />

              <p className="font-semibold text-[#5b0920]">
                No pending requests
              </p>

              <p className="text-sm text-gray-600 mt-1">
                New requests assigned to you will appear here.
              </p>

            </div>

          ) : (

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

              {pendingAssignments.map((item) => (

                <div
                  key={item._id}
                  className={`${dashboardCardClass} p-5`}
                >

                  <div className="flex justify-between items-start gap-3">

                    <div>
                      <p className="text-xs text-gray-500">
                        Incident number
                      </p>

                      <h4 className="font-bold mt-1 text-[#5b0920]">
                        {item.incident?.incidentNumber || "Incident"}
                      </h4>
                    </div>

                    <span className="text-xs bg-amber-100 text-amber-800 px-3 py-1 rounded-full">
                      New request
                    </span>

                  </div>

                  <div className="mt-4 space-y-2 text-sm text-gray-600">

                    <p className="flex items-center gap-2">
                      <AlertTriangle size={16} />
                      {item.incident?.incidentType?.replace("_", " ") || "Emergency"}
                    </p>

                    <p className="flex items-center gap-2">
                      <Clock size={16} />
                      {item.offeredAt
                        ? new Date(item.offeredAt).toLocaleString()
                        : "Time unavailable"}
                    </p>

                  </div>

                  {item.incident?.locationSession?.location && (
                    <div className="mt-4 rounded-lg bg-blue-50 p-3 text-sm text-blue-900">
                      <p className="font-semibold flex items-center gap-2">
                        <MapPin size={16} />
                        Woman's latest shared location
                      </p>
                      <p className="mt-1 text-xs">
                        Last updated: {item.incident.locationSession.lastUpdated
                          ? new Date(item.incident.locationSession.lastUpdated).toLocaleString()
                          : "Time unavailable"}
                        {!item.incident.locationSession.isActive && " (sharing session inactive)"}
                      </p>
                      <a
                        href={`https://www.google.com/maps?q=${item.incident.locationSession.location.latitude},${item.incident.locationSession.location.longitude}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 mt-2 font-semibold underline"
                      >
                        Open location in Google Maps
                      </a>
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row gap-3 mt-5">

                    <button
                      onClick={() => respondToAssignment(item._id, "accept")}
                      disabled={actionId === item._id}
                      className="flex-1 flex justify-center items-center gap-2 bg-green-700 hover:bg-green-800 text-white rounded-xl py-3 font-semibold disabled:opacity-50"
                    >
                      <CheckCircle size={17} />
                      Accept
                    </button>

                    <button
                      onClick={() => respondToAssignment(item._id, "decline")}
                      disabled={actionId === item._id}
                      className="flex-1 flex justify-center items-center gap-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl py-3 font-semibold disabled:opacity-50"
                    >
                      <XCircle size={17} />
                      Decline
                    </button>

                  </div>

                </div>

              ))}

            </div>

          )}

        </section>

        {/* Assignment history */}
        <section id="assignment-history" className="scroll-mt-28">

          <h3 className="text-xl font-bold text-[#5b0920] mb-4">
            Assignment History
          </h3>

          <div className={`${dashboardCardClass} overflow-hidden`}>

            {assignments.length === 0 ? (

              <p className="p-6 text-sm text-gray-600 text-center">
                Your assignment history will appear here.
              </p>

            ) : (

              <div className="divide-y divide-[#ead8d9]">

                {assignments.map((item) => {
                  const claimedByAnotherVolunteer =
                    isOfferClaimedByAnotherVolunteer(item);

                  const effectivelyCancelled =
                    item.status === "offered" &&
                    (
                      claimedByAnotherVolunteer ||
                      ["resolved", "cancelled"].includes(item.incident?.status)
                    );

                  const displayedStatus = effectivelyCancelled
                    ? "cancelled"
                    : item.status;

                  const displayedCancellationReason =
                    item.cancellationReason ||
                    (
                      claimedByAnotherVolunteer
                        ? "Another volunteer is already assisting this incident."
                        : item.incident?.status === "resolved"
                          ? "This emergency incident has been resolved."
                          : item.incident?.status === "cancelled"
                            ? "This emergency incident has been cancelled."
                            : ""
                    );

                  return (
                    <div
                      key={item._id}
                      className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >

                      <div className="min-w-0">

                        <p className="font-semibold text-[#5b0920]">
                          {item.incident?.incidentNumber || "Incident"}
                        </p>

                        <p className="text-sm text-gray-600 capitalize mt-1">
                          {item.incident?.incidentType?.replace("_", " ") || "Emergency"}
                        </p>

                        {["accepted", "responding"].includes(item.status) &&
                          item.incident?.locationSession?.location && (
                            <a
                              href={`https://www.google.com/maps?q=${item.incident.locationSession.location.latitude},${item.incident.locationSession.location.longitude}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 mt-2 text-sm font-semibold text-blue-700 underline"
                            >
                              <MapPin size={15} />
                              View woman's latest location
                            </a>
                          )}

                        {displayedStatus === "cancelled" &&
                          displayedCancellationReason && (
                            <p className="mt-2 text-sm text-gray-600 bg-gray-50 border border-gray-200 rounded-lg p-3">
                              <span className="font-semibold">
                                Why was this request closed?
                              </span>
                              <span className="block mt-1">
                                {displayedCancellationReason}
                              </span>
                            </p>
                          )}

                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-center gap-3 shrink-0">

                        <span
                          className={`text-xs font-semibold px-3 py-2 rounded-full capitalize w-fit ${
                            item.incident?.status === "resolved" &&
                            ["accepted", "responding"].includes(item.status)
                              ? "bg-green-100 text-green-800"
                              : displayedStatus === "accepted" ||
                                displayedStatus === "completed"
                                ? "bg-green-100 text-green-800"
                                : displayedStatus === "declined" ||
                                  displayedStatus === "cancelled"
                                  ? "bg-gray-100 text-gray-700"
                                  : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {item.incident?.status === "resolved" &&
                          ["accepted", "responding"].includes(item.status)
                            ? "Resolved — status needs syncing"
                            : displayedStatus}
                        </span>

                        {["accepted", "responding"].includes(item.status) && (
                          <button
                            onClick={() => completeAssignment(item._id)}
                            disabled={actionId === item._id}
                            className="inline-flex items-center justify-center gap-2 bg-[#7b1835] hover:bg-[#5b0920] text-white rounded-xl px-4 py-2.5 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {actionId === item._id ? (
                              <>
                                <LoaderCircle size={16} className="animate-spin" />
                                Updating...
                              </>
                            ) : (
                              <>
                                <CheckCircle size={16} />
                                {item.incident?.status === "resolved"
                                  ? "Sync status"
                                  : "Complete"}
                              </>
                            )}
                          </button>
                        )}

                      </div>

                    </div>
                  );
                })}

              </div>

            )}

          </div>

        </section>

        {/* Help & Support */}
        <section
          id="support"
          className="mt-8 sm:mt-10 scroll-mt-28 overflow-hidden rounded-3xl border border-[#d9b8c0] bg-gradient-to-br from-[#fff7f4] via-white to-[#f9eaf0] shadow-lg"
        >
          <div className="h-2 bg-gradient-to-r from-[#5b0920] via-[#91385d] to-[#e2b968]" />

          <div className="p-5 sm:p-8 lg:p-9">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              <div className="flex items-start gap-4 min-w-0">
                <div className="w-14 h-14 sm:w-16 sm:h-16 shrink-0 rounded-2xl bg-[#5b0920] text-[#f2dba8] flex items-center justify-center shadow-md">
                  <Headset size={29} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#a46a77]">
                    We are here to guide you
                  </p>
                  <h3 className="text-xl sm:text-2xl font-bold text-[#5b0920] mt-1">
                    Help & Support
                  </h3>
                  <p className="text-sm sm:text-base text-gray-600 mt-2 leading-6 max-w-2xl">
                    Have a question about volunteering, receiving assignments or using GOVINDRAKSHA? Reach out to our support team by email. We welcome your questions and feedback.
                  </p>
                </div>
              </div>

              <div className="w-full lg:w-auto lg:min-w-[320px] rounded-2xl border border-[#e4cbd1] bg-white/90 p-5 shadow-sm">
                <div className="flex items-center gap-2 text-[#91385d] text-sm font-semibold">
                  <Mail size={18} />
                  Email support
                </div>
                <a
                  href="mailto:govindraksha.support@gmail.com?subject=GOVINDRAKSHA%20Support%20Request"
                  className="mt-2 inline-flex items-center gap-2 break-all text-base sm:text-lg font-bold text-[#5b0920] hover:text-[#91385d] underline underline-offset-4 transition"
                >
                  govindraksha.support@gmail.com
                  <ArrowUpRight size={17} className="shrink-0" />
                </a>
                <p className="text-xs text-gray-500 mt-3 leading-5">
                  For volunteer account, assignment and platform-related questions. Email support is not an emergency response service.
                </p>
              </div>
            </div>

            <div className="mt-6 rounded-xl bg-[#fff0e8] border border-[#f0d6c8] px-4 py-3 text-sm text-[#70404a] leading-6">
              <div className="grid grid-cols-[max-content_1fr] gap-x-1">
                <strong>During an active emergency:</strong>
                <span>
                  Follow your assigned response procedures, coordinate through the
                  GOVINDRAKSHA platform, and contact local emergency services when
                  necessary. Do not wait for an email reply to respond to an emergency.
                </span>
              </div>
            </div>
          </div>
        </section>

      </main>

      {/* GOVINDRAKSHA Footer */}
      <footer className="mt-10 bg-[#3f0618] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-10 py-8 sm:py-10">
          <div className="grid grid-cols-1 md:grid-cols-[1.4fr_1fr_1fr] gap-8">
            <div>
              <p className="text-xl font-bold tracking-wide text-[#f2dba8]">GOVINDRAKSHA</p>
              <p className="mt-3 max-w-md text-sm leading-6 text-pink-100/80">
                A platform connecting women who need emergency assistance with trusted volunteers and support resources. Thank you for helping make communities safer.
              </p>
            </div>

            <div>
              <h4 className="font-semibold text-[#f2dba8]">Quick links</h4>
              <div className="mt-3 flex flex-col items-start gap-2 text-sm text-pink-100/85">
                <a href="#new-assignment-requests" className="hover:text-white transition">New Assignment Requests</a>
                <a href="#assignment-history" className="hover:text-white transition">Assignment History</a>
                <a href="#support" className="hover:text-white transition">Help & Support</a>
              </div>
            </div>

            <div>
              <h4 className="font-semibold text-[#f2dba8]">Contact</h4>
              <a
                href="mailto:govindraksha.support@gmail.com?subject=GOVINDRAKSHA%20Support%20Request"
                className="mt-3 inline-flex items-center gap-2 text-sm text-pink-100/90 hover:text-white break-all transition"
              >
                <Mail size={16} className="shrink-0" />
                govindraksha.support@gmail.com
              </a>
              <p className="mt-3 text-xs leading-5 text-pink-100/65">
                This email address must be created and activated before it can receive messages.
              </p>
            </div>
          </div>

          <div className="mt-8 border-t border-white/15 pt-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-pink-100/65">
            <p>© {new Date().getFullYear()} GOVINDRAKSHA. All rights reserved.</p>
            <p className="text-center">Every Draupadi deserves a Govind.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default VolunteerDashboard;
