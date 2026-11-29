
import { useCallback, useEffect, useState } from "react";
import {
  Clock,
  CheckCircle,
  XCircle,
  RefreshCw,
  LogOut,
  AlertTriangle,
  Power,
  LoaderCircle
} from "lucide-react";

import BrandHeader from "../components/BrandHeader";

const API_URL = "";

function VolunteerDashboard() {
  const token = localStorage.getItem("token");

  const [profile, setProfile] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [actionId, setActionId] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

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

  // Load dashboard and refresh assignments every 15 seconds
  useEffect(() => {
    loadDashboard();

    const interval = setInterval(loadDashboard, 15000);

    return () => clearInterval(interval);
  }, [loadDashboard]);

  // Toggle volunteer availability
  const toggleAvailability = async () => {
    if (!profile) return;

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

      setMessage("Availability updated successfully.");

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
    } finally {
      setActionId(null);
    }
  };

  // Logout
  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "/login";
  };

  // Assignment counts
  const pendingAssignments = assignments.filter(
    (item) => item.status === "offered"
  );

  const acceptedAssignments = assignments.filter(
    (item) => ["accepted", "responding"].includes(item.status)
  );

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
        <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-10 py-4 flex justify-between items-center gap-3">

          <div className="flex items-center gap-3 min-w-0">
            <BrandHeader dark compact />

            <span className="hidden sm:block text-xs text-pink-100 border-l border-white/30 pl-3">
              Volunteer Dashboard
            </span>
          </div>

          <button
            onClick={logout}
            className="flex items-center gap-2 bg-white/10 hover:bg-white/20 px-3 py-2 rounded-lg text-sm shrink-0"
          >
            <LogOut size={17} />
            Logout
          </button>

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

          <div className="bg-white border border-[#f0dfdc] rounded-2xl p-5 shadow-sm">
            <p className="text-sm text-gray-500">
              Pending Requests
            </p>

            <h3 className="text-3xl font-bold mt-2">
              {pendingAssignments.length}
            </h3>
          </div>

          <div className="bg-white border border-[#f0dfdc] rounded-2xl p-5 shadow-sm">
            <p className="text-sm text-gray-500">
              Accepted Requests
            </p>

            <h3 className="text-3xl font-bold mt-2">
              {acceptedAssignments.length}
            </h3>
          </div>

          <div className="bg-white border border-[#f0dfdc] rounded-2xl p-5 shadow-sm">
            <p className="text-sm text-gray-500">
              Total Assignments
            </p>

            <h3 className="text-3xl font-bold mt-2">
              {assignments.length}
            </h3>
          </div>

        </section>

        {/* Volunteer availability */}
        <section className="bg-white border border-[#f0dfdc] rounded-2xl p-5 sm:p-6 shadow-sm mb-8">

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">

            <div>
              <h3 className="font-bold text-lg flex items-center gap-2">
                <Power size={20} />
                Volunteer Availability
              </h3>

              <p className="text-sm text-gray-500 mt-1">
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
                  !profile?.isVerified ||
                  profile?.verificationStatus !== "approved"
                }
                className={`px-5 py-3 rounded-xl font-semibold text-white disabled:opacity-50 ${
                  profile?.isAvailable
                    ? "bg-gray-600 hover:bg-gray-700"
                    : "bg-[#7b1835] hover:bg-[#5b0920]"
                }`}
              >
                {updating
                  ? "Updating..."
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

        </section>

        {/* New assignment requests */}
        <section className="mb-8">

          <h3 className="text-xl font-bold mb-4">
            New Assignment Requests
          </h3>

          {pendingAssignments.length === 0 ? (

            <div className="bg-white border border-[#f0dfdc] rounded-2xl p-8 text-center">

              <AlertTriangle
                className="mx-auto text-gray-400 mb-3"
                size={30}
              />

              <p className="font-semibold">
                No pending requests
              </p>

              <p className="text-sm text-gray-500 mt-1">
                New requests assigned to you will appear here.
              </p>

            </div>

          ) : (

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

              {pendingAssignments.map((item) => (

                <div
                  key={item._id}
                  className="bg-white border border-amber-200 rounded-2xl p-5 shadow-sm"
                >

                  <div className="flex justify-between items-start gap-3">

                    <div>
                      <p className="text-xs text-gray-500">
                        Incident number
                      </p>

                      <h4 className="font-bold mt-1">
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
        <section>

          <h3 className="text-xl font-bold mb-4">
            Assignment History
          </h3>

          <div className="bg-white border border-[#f0dfdc] rounded-2xl overflow-hidden">

            {assignments.length === 0 ? (

              <p className="p-6 text-sm text-gray-500 text-center">
                Your assignment history will appear here.
              </p>

            ) : (

              <div className="divide-y divide-[#f3e6e3]">

                {assignments.map((item) => (

                  <div
                    key={item._id}
                    className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >

                    <div>
                      <p className="font-semibold">
                        {item.incident?.incidentNumber || "Incident"}
                      </p>

                      <p className="text-sm text-gray-500 capitalize mt-1">
                        {item.incident?.incidentType?.replace("_", " ") || "Emergency"}
                      </p>
                    </div>

                    <span
                      className={`text-xs font-semibold px-3 py-2 rounded-full capitalize w-fit ${
                        item.status === "accepted" ||
                        item.status === "completed"
                          ? "bg-green-100 text-green-800"
                          : item.status === "declined" ||
                            item.status === "cancelled"
                            ? "bg-gray-100 text-gray-700"
                            : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {item.status}
                    </span>

                  </div>

                ))}

              </div>

            )}

          </div>

        </section>

      </main>

    </div>
  );
}

export default VolunteerDashboard;
