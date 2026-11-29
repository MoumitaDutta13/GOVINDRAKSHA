
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

import {
  Users,
  Clock,
  CheckCircle,
  XCircle,
  LogOut,
  RefreshCw,
  Mail,
  Phone,
  Building2,
  UserRound,
  ClipboardList,
  AlertTriangle,
  CalendarDays,
  Activity,
  Eye,
  Navigation,
  Radio,
  UserPlus,
  ChevronDown,
  ChevronUp
} from "lucide-react";

import BrandHeader from "../components/BrandHeader";

function AdminDashboard() {
  const navigate = useNavigate();

  const token = localStorage.getItem("token");

  let user = null;

  try {
    user = JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    user = null;
  }

  const [volunteers, setVolunteers] = useState([]);
  const [incidents, setIncidents] = useState([]);

  const [activeFilter, setActiveFilter] = useState("all");
  const [incidentFilter, setIncidentFilter] = useState("all");

  const [loading, setLoading] = useState(true);
  const [incidentLoading, setIncidentLoading] = useState(true);

  const [error, setError] = useState("");
  const [incidentError, setIncidentError] = useState("");

  const [actionLoading, setActionLoading] = useState("");

  // Assignment-related states
  const [expandedIncident, setExpandedIncident] = useState(null);
  const [eligibleVolunteers, setEligibleVolunteers] = useState({});
  const [incidentAssignments, setIncidentAssignments] = useState({});
  const [assignmentLoading, setAssignmentLoading] = useState({});
  const [assignmentActionLoading, setAssignmentActionLoading] = useState({});
  const [selectedVolunteers, setSelectedVolunteers] = useState({});
  const [assignmentErrors, setAssignmentErrors] = useState({});
  const [assignmentMessages, setAssignmentMessages] = useState({});

  const authConfig = {
    headers: {
      Authorization: `Bearer ${token}`
    }
  };

  // FETCH VOLUNTEERS
  const fetchVolunteers = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await axios.get(
        "/api/admin/volunteers",
        authConfig
      );

      setVolunteers(response.data.volunteers || []);

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load volunteer information."
      );
    } finally {
      setLoading(false);
    }
  };

  // FETCH EMERGENCY INCIDENTS
  const fetchIncidents = async () => {
    setIncidentLoading(true);
    setIncidentError("");

    try {
      const response = await axios.get(
        "/api/admin/incidents",
        authConfig
      );

      setIncidents(response.data.incidents || []);

    } catch (err) {
      setIncidentError(
        err.response?.data?.message ||
        "Unable to load emergency incidents."
      );
    } finally {
      setIncidentLoading(false);
    }
  };

  // INITIAL DATA LOADING
  useEffect(() => {
    if (!token || !user || user.role !== "admin") {
      navigate("/login", { replace: true });
      return;
    }

    fetchVolunteers();
    fetchIncidents();
  }, []);

  // AUTOMATIC INCIDENT REFRESH
  useEffect(() => {
    if (!token || !user || user.role !== "admin") {
      return;
    }

    const intervalId = setInterval(() => {
      fetchIncidents();
    }, 15000);

    return () => clearInterval(intervalId);
  }, []);

  // VOLUNTEER COUNTS
  const volunteerCounts = useMemo(() => ({
    all: volunteers.length,
    pending: volunteers.filter(
      v => v.verificationStatus === "pending"
    ).length,
    approved: volunteers.filter(
      v => v.verificationStatus === "approved"
    ).length,
    rejected: volunteers.filter(
      v => v.verificationStatus === "rejected"
    ).length
  }), [volunteers]);

  const filteredVolunteers = volunteers.filter(volunteer => {
    return activeFilter === "all" ||
      volunteer.verificationStatus === activeFilter;
  });

  // INCIDENT COUNTS
  const incidentCounts = useMemo(() => ({
    all: incidents.length,
    active: incidents.filter(
      i => i.status === "active"
    ).length,
    acknowledged: incidents.filter(
      i => i.status === "acknowledged"
    ).length,
    responding: incidents.filter(
      i => i.status === "responding"
    ).length,
    resolved: incidents.filter(
      i => i.status === "resolved"
    ).length,
    cancelled: incidents.filter(
      i => i.status === "cancelled"
    ).length
  }), [incidents]);

  const filteredIncidents = incidents.filter(incident => {
    return incidentFilter === "all" ||
      incident.status === incidentFilter;
  });

  // APPROVE OR REJECT VOLUNTEER
  const handleDecision = async (responderId, decision) => {
    const confirmed = window.confirm(
      `Are you sure you want to ${decision} this volunteer?`
    );

    if (!confirmed) return;

    setActionLoading(responderId);

    try {
      await axios.put(
        `/api/admin/volunteers/${responderId}/${decision}`,
        {},
        authConfig
      );

      await fetchVolunteers();

    } catch (err) {
      alert(
        err.response?.data?.message ||
        `Unable to ${decision} volunteer.`
      );
    } finally {
      setActionLoading("");
    }
  };

  // UPDATE INCIDENT RESPONSE STATUS
  const handleIncidentAction = async (incident, action) => {
    const actionLabels = {
      acknowledge: "acknowledge",
      respond: "mark this incident as responding",
      resolve: "resolve"
    };

    let resolutionNote = "";

    if (action === "resolve") {
      resolutionNote = window.prompt(
        "Enter a short resolution note:"
      );

      if (resolutionNote === null) return;

      resolutionNote = resolutionNote.trim();

      if (!resolutionNote) {
        alert(
          "Please enter a resolution note before resolving the incident."
        );
        return;
      }
    } else {
      const confirmed = window.confirm(
        `Are you sure you want to ${actionLabels[action]} this incident?`
      );

      if (!confirmed) return;
    }

    const loadingKey = `incident-${incident._id}`;
    setActionLoading(loadingKey);

    try {
      const body = action === "resolve"
        ? { resolutionNote }
        : {};

      await axios.put(
        `/api/admin/incidents/${incident._id}/${action}`,
        body,
        authConfig
      );

      await fetchIncidents();

    } catch (err) {
      alert(
        err.response?.data?.message ||
        "Unable to update the incident status."
      );
    } finally {
      setActionLoading("");
    }
  };

  // LOAD ELIGIBLE VOLUNTEERS AND EXISTING ASSIGNMENTS
  const loadIncidentAssignments = async (incidentId) => {
    setAssignmentLoading(previous => ({
      ...previous,
      [incidentId]: true
    }));

    setAssignmentErrors(previous => ({
      ...previous,
      [incidentId]: ""
    }));

    try {
      const [eligibleResponse, assignmentResponse] = await Promise.all([
        axios.get(
          `/api/assignments/incidents/${incidentId}/eligible-volunteers`,
          authConfig
        ),
        axios.get(
          `/api/assignments/incidents/${incidentId}`,
          authConfig
        )
      ]);

      const eligibleData = eligibleResponse.data;
      const assignmentData = assignmentResponse.data;

      setEligibleVolunteers(previous => ({
        ...previous,
        [incidentId]:
          eligibleData.volunteers ||
          eligibleData.responders ||
          eligibleData.eligibleVolunteers ||
          []
      }));

      setIncidentAssignments(previous => ({
        ...previous,
        [incidentId]: assignmentData.assignments || []
      }));

    } catch (err) {
      setAssignmentErrors(previous => ({
        ...previous,
        [incidentId]:
          err.response?.data?.message ||
          "Unable to load volunteer assignments."
      }));
    } finally {
      setAssignmentLoading(previous => ({
        ...previous,
        [incidentId]: false
      }));
    }
  };

  // OPEN OR CLOSE ASSIGNMENT PANEL
  const toggleAssignmentPanel = async (incidentId) => {
    if (expandedIncident === incidentId) {
      setExpandedIncident(null);
      return;
    }

    setExpandedIncident(incidentId);

    await loadIncidentAssignments(incidentId);
  };

  // ASSIGN A VOLUNTEER TO AN INCIDENT
  const handleAssignVolunteer = async (incidentId) => {
    const responderId = selectedVolunteers[incidentId];

    if (!responderId) {
      setAssignmentErrors(previous => ({
        ...previous,
        [incidentId]: "Please select a volunteer first."
      }));
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to assign this volunteer to the incident?"
    );

    if (!confirmed) return;

    setAssignmentActionLoading(previous => ({
      ...previous,
      [incidentId]: true
    }));

    setAssignmentErrors(previous => ({
      ...previous,
      [incidentId]: ""
    }));

    setAssignmentMessages(previous => ({
      ...previous,
      [incidentId]: ""
    }));

    try {
      const response = await axios.post(
        `/api/assignments/incidents/${incidentId}/assign`,
        { responderId },
        authConfig
      );

      setAssignmentMessages(previous => ({
        ...previous,
        [incidentId]:
          response.data.message ||
          "Volunteer assigned successfully."
      }));

      setSelectedVolunteers(previous => ({
        ...previous,
        [incidentId]: ""
      }));

      await Promise.all([
        loadIncidentAssignments(incidentId),
        fetchVolunteers()
      ]);

    } catch (err) {
      setAssignmentErrors(previous => ({
        ...previous,
        [incidentId]:
          err.response?.data?.message ||
          "Unable to assign this volunteer."
      }));
    } finally {
      setAssignmentActionLoading(previous => ({
        ...previous,
        [incidentId]: false
      }));
    }
  };

  // LOGOUT
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#fffaf7] text-gray-800">

      {/* HEADER */}
      <header className="bg-[#5b0920] text-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-5 py-4 flex justify-between items-center gap-3">

          <div className="flex items-center gap-3 min-w-0">
            <BrandHeader dark compact />

            <span className="hidden sm:block text-xs text-pink-100 border-l border-white/30 pl-3">
              Administration Portal
            </span>
          </div>

          <button
            onClick={handleLogout}
            className="flex items-center gap-2 bg-white/10 hover:bg-white/20 px-4 py-2 rounded-xl text-sm shrink-0"
          >
            <LogOut size={17} />
            Logout
          </button>

        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-5 py-8 sm:py-9">

        {/* WELCOME */}
        <section className="mb-8">
          <p className="text-sm text-[#91385d] font-semibold tracking-wide">
            ADMINISTRATION
          </p>

          <h2 className="text-2xl sm:text-3xl font-bold text-[#5b0920] mt-2">
            Welcome, {user?.fullName || "Admin"}!
          </h2>

          <p className="text-gray-500 mt-2">
            Manage volunteers and monitor emergency incidents.
          </p>
        </section>

        {/* VOLUNTEER MANAGEMENT */}
        <section id="volunteers" className="mb-12">

          <div className="flex items-center gap-3 mb-5">
            <Users className="text-[#91385d]" size={25} />
            <h3 className="text-xl font-bold text-[#5b0920]">
              Volunteer Management
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">

            <StatCard
              title="Total Volunteers"
              count={volunteerCounts.all}
              icon={<Users size={24} />}
              color="text-[#91385d]"
              bg="bg-pink-50"
            />

            <StatCard
              title="Pending"
              count={volunteerCounts.pending}
              icon={<Clock size={24} />}
              color="text-amber-700"
              bg="bg-amber-50"
            />

            <StatCard
              title="Approved"
              count={volunteerCounts.approved}
              icon={<CheckCircle size={24} />}
              color="text-green-700"
              bg="bg-green-50"
            />

            <StatCard
              title="Rejected"
              count={volunteerCounts.rejected}
              icon={<XCircle size={24} />}
              color="text-red-700"
              bg="bg-red-50"
            />

          </div>

          <div className="bg-white rounded-2xl border border-pink-100 shadow-sm overflow-hidden">

            <div className="p-5 border-b border-gray-100 flex flex-wrap justify-between items-center gap-3">
              <div>
                <h4 className="font-bold text-[#5b0920]">
                  Volunteer Applications
                </h4>

                <p className="text-sm text-gray-500 mt-1">
                  Review and manage volunteer verification.
                </p>
              </div>

              <button
                onClick={fetchVolunteers}
                disabled={loading}
                className="flex items-center gap-2 text-sm font-semibold text-[#91385d] hover:bg-pink-50 px-3 py-2 rounded-lg disabled:opacity-50"
              >
                <RefreshCw
                  size={16}
                  className={loading ? "animate-spin" : ""}
                />
                Refresh
              </button>
            </div>

            {/* VOLUNTEER FILTERS */}
            <div className="flex gap-2 overflow-x-auto p-4 border-b border-gray-100">
              {[
                { id: "all", label: "All" },
                { id: "pending", label: "Pending" },
                { id: "approved", label: "Approved" },
                { id: "rejected", label: "Rejected" }
              ].map(filter => (
                <button
                  key={filter.id}
                  onClick={() => setActiveFilter(filter.id)}
                  className={`px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap ${
                    activeFilter === filter.id
                      ? "bg-[#91385d] text-white"
                      : "bg-gray-100 text-gray-600 hover:bg-pink-50"
                  }`}
                >
                  {filter.label} ({volunteerCounts[filter.id]})
                </button>
              ))}
            </div>

            <div className="p-5">

              {loading ? (
                <LoadingMessage message="Loading volunteers..." />
              ) : error ? (
                <ErrorMessage
                  message={error}
                  onRetry={fetchVolunteers}
                />
              ) : filteredVolunteers.length === 0 ? (
                <EmptyMessage message="No volunteers found in this category." />
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

                  {filteredVolunteers.map(volunteer => (
                    <div
                      key={volunteer._id}
                      className="border border-gray-200 rounded-2xl p-5"
                    >

                      <div className="flex justify-between items-start gap-3">
                        <div className="flex items-center gap-3 min-w-0">

                          <div className="w-12 h-12 shrink-0 rounded-xl bg-pink-50 flex items-center justify-center text-[#91385d]">
                            <UserRound size={25} />
                          </div>

                          <div className="min-w-0">
                            <h4 className="font-bold text-[#5b0920] truncate">
                              {volunteer.fullName}
                            </h4>

                            <p className="text-xs text-gray-500">
                              Volunteer
                            </p>
                          </div>
                        </div>

                        <StatusBadge status={volunteer.verificationStatus} />
                      </div>

                      <div className="mt-5 space-y-3 text-sm text-gray-600">
                        <DetailRow
                          icon={<Mail size={16} />}
                          text={volunteer.email}
                        />

                        <DetailRow
                          icon={<Phone size={16} />}
                          text={volunteer.phoneNumber}
                        />

                        <DetailRow
                          icon={<Building2 size={16} />}
                          text={volunteer.organizationName || "Independent Volunteer"}
                        />
                      </div>

                      <div className="mt-5 pt-4 border-t border-gray-100 flex gap-8 text-xs">

                        <div>
                          <p className="text-gray-400">Verification</p>
                          <p className="font-semibold mt-1">
                            {volunteer.isVerified ? "Verified" : "Not verified"}
                          </p>
                        </div>

                        <div>
                          <p className="text-gray-400">Availability</p>
                          <p className="font-semibold mt-1">
                            {volunteer.isAvailable ? "Available" : "Unavailable"}
                          </p>
                        </div>

                      </div>

                      {volunteer.verificationStatus === "pending" && (
                        <div className="flex gap-3 mt-5">

                          <button
                            onClick={() => handleDecision(volunteer._id, "approve")}
                            disabled={actionLoading === volunteer._id}
                            className="flex-1 bg-green-700 text-white py-2.5 rounded-lg text-sm font-semibold hover:bg-green-800 disabled:opacity-50"
                          >
                            {actionLoading === volunteer._id ? "Updating..." : "Approve"}
                          </button>

                          <button
                            onClick={() => handleDecision(volunteer._id, "reject")}
                            disabled={actionLoading === volunteer._id}
                            className="flex-1 bg-red-600 text-white py-2.5 rounded-lg text-sm font-semibold hover:bg-red-700 disabled:opacity-50"
                          >
                            {actionLoading === volunteer._id ? "Updating..." : "Reject"}
                          </button>

                        </div>
                      )}

                    </div>
                  ))}

                </div>
              )}

            </div>
          </div>
        </section>

        {/* EMERGENCY MONITORING */}
        <section id="incidents">

          <div className="flex flex-wrap justify-between items-center gap-3 mb-5">

            <div className="flex items-center gap-3">
              <AlertTriangle className="text-[#91385d]" size={25} />

              <div>
                <h3 className="text-xl font-bold text-[#5b0920]">
                  Emergency Monitoring
                </h3>

                <p className="text-sm text-gray-500">
                  Monitor reported emergency incidents.
                </p>
              </div>
            </div>

            <button
              onClick={fetchIncidents}
              disabled={incidentLoading}
              className="flex items-center gap-2 text-sm font-semibold text-[#91385d] hover:bg-pink-50 px-3 py-2 rounded-lg disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={incidentLoading ? "animate-spin" : ""}
              />
              Refresh Incidents
            </button>

          </div>

          {/* INCIDENT STATISTICS */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">

            <StatCard
              title="Total Incidents"
              count={incidentCounts.all}
              icon={<ClipboardList size={23} />}
              color="text-[#91385d]"
              bg="bg-pink-50"
            />

            <StatCard
              title="Active"
              count={incidentCounts.active}
              icon={<AlertTriangle size={23} />}
              color="text-red-700"
              bg="bg-red-50"
            />

            <StatCard
              title="Acknowledged"
              count={incidentCounts.acknowledged}
              icon={<Clock size={23} />}
              color="text-blue-700"
              bg="bg-blue-50"
            />

            <StatCard
              title="Responding"
              count={incidentCounts.responding}
              icon={<Activity size={23} />}
              color="text-amber-700"
              bg="bg-amber-50"
            />

            <StatCard
              title="Resolved"
              count={incidentCounts.resolved}
              icon={<CheckCircle size={23} />}
              color="text-green-700"
              bg="bg-green-50"
            />

            <StatCard
              title="Cancelled"
              count={incidentCounts.cancelled}
              icon={<XCircle size={23} />}
              color="text-gray-600"
              bg="bg-gray-100"
            />

          </div>

          {/* INCIDENT RECORDS */}
          <div className="bg-white rounded-2xl border border-pink-100 shadow-sm overflow-hidden">

            <div className="p-5 border-b border-gray-100">
              <h4 className="font-bold text-[#5b0920]">
                Emergency Incident Records
              </h4>

              <p className="text-sm text-gray-500 mt-1">
                View incident details, reported locations and manage volunteer assignments.
              </p>
            </div>

            {/* INCIDENT FILTERS */}
            <div className="flex gap-2 overflow-x-auto p-4 border-b border-gray-100">
              {[
                { id: "all", label: "All", count: incidentCounts.all },
                { id: "active", label: "Active", count: incidentCounts.active },
                { id: "acknowledged", label: "Acknowledged", count: incidentCounts.acknowledged },
                { id: "responding", label: "Responding", count: incidentCounts.responding },
                { id: "resolved", label: "Resolved", count: incidentCounts.resolved },
                { id: "cancelled", label: "Cancelled", count: incidentCounts.cancelled }
              ].map(filter => (
                <button
                  key={filter.id}
                  onClick={() => setIncidentFilter(filter.id)}
                  className={`px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap ${
                    incidentFilter === filter.id
                      ? "bg-[#91385d] text-white"
                      : "bg-gray-100 text-gray-600 hover:bg-pink-50"
                  }`}
                >
                  {filter.label} ({filter.count})
                </button>
              ))}
            </div>

            <div className="p-5">

              {incidentLoading ? (
                <LoadingMessage message="Loading emergency incidents..." />
              ) : incidentError ? (
                <ErrorMessage
                  message={incidentError}
                  onRetry={fetchIncidents}
                />
              ) : filteredIncidents.length === 0 ? (
                <EmptyMessage message="No emergency incidents found in this category." />
              ) : (
                <div className="space-y-5">

                  {filteredIncidents.map(incident => {

                    const session = incident.locationSession;
                    const latestLocation = session?.location || null;
                    const initialLocation = incident.initialLocation || null;

                    const displayLocation = latestLocation || initialLocation;

                    const hasCoordinates =
                      Number.isFinite(displayLocation?.latitude) &&
                      Number.isFinite(displayLocation?.longitude);

                    const isAssignmentPanelOpen =
                      expandedIncident === incident._id;

                    const eligibleList =
                      eligibleVolunteers[incident._id] || [];

                    const assignmentList =
                      incidentAssignments[incident._id] || [];

                    const isAssignmentBusy =
                      assignmentLoading[incident._id];

                    const isAssigning =
                      assignmentActionLoading[incident._id];

                    return (
                      <div
                        key={incident._id}
                        className="border border-gray-200 rounded-2xl p-5"
                      >

                        {/* INCIDENT HEADER */}
                        <div className="flex flex-wrap justify-between items-start gap-3">

                          <div>
                            <p className="text-xs text-gray-400 font-semibold">
                              INCIDENT NUMBER
                            </p>

                            <h4 className="font-bold text-[#5b0920] mt-1 break-all">
                              {incident.incidentNumber}
                            </h4>
                          </div>

                          <IncidentStatusBadge status={incident.status} />

                        </div>

                        {/* USER DETAILS */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mt-5">

                          <div className="flex gap-3">
                            <div className="bg-pink-50 p-2.5 rounded-lg text-[#91385d] h-fit">
                              <UserRound size={20} />
                            </div>

                            <div className="min-w-0">
                              <p className="text-xs text-gray-400">
                                Reported By
                              </p>

                              <p className="font-semibold text-sm mt-1">
                                {incident.user?.fullName || "Unknown User"}
                              </p>

                              <p className="text-xs text-gray-500 mt-1 break-all">
                                {incident.user?.email || "Email unavailable"}
                              </p>

                              <p className="text-xs text-gray-500 mt-1">
                                {incident.user?.phoneNumber || "Phone unavailable"}
                              </p>
                            </div>
                          </div>

                          <div className="flex gap-3">
                            <div className="bg-amber-50 p-2.5 rounded-lg text-amber-700 h-fit">
                              <CalendarDays size={20} />
                            </div>

                            <div>
                              <p className="text-xs text-gray-400">
                                Reported On
                              </p>

                              <p className="font-semibold text-sm mt-1">
                                {formatDate(incident.startedAt)}
                              </p>
                            </div>
                          </div>

                          <div className="flex gap-3">
                            <div className="bg-blue-50 p-2.5 rounded-lg text-blue-700 h-fit">
                              <AlertTriangle size={20} />
                            </div>

                            <div>
                              <p className="text-xs text-gray-400">
                                Incident Type
                              </p>

                              <p className="font-semibold text-sm mt-1 uppercase">
                                {incident.incidentType?.replace("_", " ") || "Unknown"}
                              </p>
                            </div>
                          </div>

                        </div>

                        {/* LOCATION TRACKING */}
                        <div className="mt-6 border border-pink-100 rounded-xl p-4 bg-[#fffaf7]">

                          <div className="flex flex-wrap justify-between items-center gap-3">

                            <div className="flex items-center gap-2">
                              <Navigation size={19} className="text-[#91385d]" />

                              <h5 className="font-bold text-[#5b0920]">
                                Location Tracking
                              </h5>
                            </div>

                            <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full ${
                              session?.isActive
                                ? "bg-green-50 text-green-700"
                                : "bg-gray-100 text-gray-600"
                            }`}>
                              <Radio size={13} />

                              {session?.isActive
                                ? "Location Sharing Active"
                                : "Location Sharing Stopped"}
                            </span>

                          </div>

                          {/* INITIAL LOCATION */}
                          <div className="mt-5">
                            <p className="text-xs font-semibold text-gray-400">
                              INITIAL SOS LOCATION
                            </p>

                            {initialLocation ? (
                              <p className="text-sm font-medium mt-2 break-all">
                                {initialLocation.latitude}, {initialLocation.longitude}
                              </p>
                            ) : (
                              <p className="text-sm text-gray-500 mt-2">
                                Initial coordinates unavailable.
                              </p>
                            )}
                          </div>

                          {/* LATEST LOCATION */}
                          <div className="mt-5 pt-4 border-t border-pink-100">
                            <p className="text-xs font-semibold text-gray-400">
                              LATEST AVAILABLE LOCATION
                            </p>

                            {latestLocation ? (
                              <>
                                <p className="text-sm font-semibold text-[#5b0920] mt-2 break-all">
                                  {latestLocation.latitude}, {latestLocation.longitude}
                                </p>

                                <p className="text-xs text-gray-500 mt-2">
                                  Accuracy: {latestLocation.accuracy ?? "N/A"} m
                                </p>
                              </>
                            ) : (
                              <p className="text-sm text-gray-500 mt-2">
                                No updated location is available.
                              </p>
                            )}
                          </div>

                          {/* LOCATION UPDATE TIME */}
                          <div className="mt-4 pt-4 border-t border-pink-100">
                            <p className="text-xs text-gray-400">
                              LAST LOCATION UPDATE
                            </p>

                            <p className="text-sm font-medium mt-1">
                              {formatDate(session?.lastUpdated)}
                            </p>
                          </div>

                          {/* MAP BUTTON */}
                          {hasCoordinates && (
                            <a
                              href={`https://www.google.com/maps?q=${displayLocation.latitude},${displayLocation.longitude}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-2 mt-5 bg-[#5b0920] text-white px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-[#76132f]"
                            >
                              <Eye size={16} />
                              View Latest Location
                            </a>
                          )}

                        </div>

                        {/* VOLUNTEER ASSIGNMENT PANEL */}
                        <div className="mt-6 border border-[#e8cfd5] rounded-xl overflow-hidden">

                          <button
                            onClick={() => toggleAssignmentPanel(incident._id)}
                            className="w-full flex flex-wrap justify-between items-center gap-3 p-4 text-left bg-[#fff8f7] hover:bg-[#f9eeee]"
                          >

                            <div className="flex items-center gap-3">
                              <div className="p-2 rounded-lg bg-[#f5e5eb] text-[#91385d]">
                                <UserPlus size={20} />
                              </div>

                              <div>
                                <h5 className="font-bold text-[#5b0920]">
                                  Volunteer Assignments
                                </h5>

                                <p className="text-xs text-gray-500 mt-1">
                                  Assign and monitor volunteers for this incident.
                                </p>
                              </div>
                            </div>

                            {isAssignmentPanelOpen ? (
                              <ChevronUp size={20} className="text-[#91385d]" />
                            ) : (
                              <ChevronDown size={20} className="text-[#91385d]" />
                            )}

                          </button>

                          {isAssignmentPanelOpen && (
                            <div className="p-4 sm:p-5 border-t border-[#e8cfd5]">

                              {assignmentErrors[incident._id] && (
                                <div className="mb-4 p-3 rounded-lg bg-red-50 text-red-700 text-sm">
                                  {assignmentErrors[incident._id]}
                                </div>
                              )}

                              {assignmentMessages[incident._id] && (
                                <div className="mb-4 p-3 rounded-lg bg-green-50 text-green-800 text-sm">
                                  {assignmentMessages[incident._id]}
                                </div>
                              )}

                              {isAssignmentBusy ? (
                                <LoadingMessage message="Loading eligible volunteers and assignments..." />
                              ) : (
                                <>

                                  {/* ASSIGNMENT FORM */}
                                  {["active", "acknowledged", "responding"].includes(incident.status) && (
                                    <div className="mb-6">

                                      <h6 className="font-bold text-[#5b0920] mb-2">
                                        Assign a Volunteer
                                      </h6>

                                      <p className="text-sm text-gray-500 mb-4">
                                        Only approved, verified and available volunteers can be assigned.
                                      </p>

                                      {eligibleList.length === 0 ? (
                                        <div className="p-4 rounded-lg bg-amber-50 text-amber-800 text-sm">
                                          No eligible volunteers are currently available for this incident.
                                        </div>
                                      ) : (
                                        <div className="flex flex-col sm:flex-row gap-3">

                                          <select
                                            value={selectedVolunteers[incident._id] || ""}
                                            onChange={(e) => {
                                              setSelectedVolunteers(previous => ({
                                                ...previous,
                                                [incident._id]: e.target.value
                                              }));
                                            }}
                                            className="flex-1 min-w-0 border border-[#e5c9c5] rounded-lg px-3 py-3 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#91385d]"
                                          >
                                            <option value="">
                                              Select an available volunteer
                                            </option>

                                            {eligibleList.map(volunteer => {
                                              const responderId =
                                                volunteer._id || volunteer.id;

                                              const volunteerUser =
                                                volunteer.user || volunteer;

                                              return (
                                                <option
                                                  key={responderId}
                                                  value={responderId}
                                                >
                                                  {volunteerUser.fullName || volunteer.fullName || "Volunteer"}
                                                  {" — "}
                                                  {volunteerUser.phoneNumber || volunteer.phoneNumber || "Phone unavailable"}
                                                </option>
                                              );
                                            })}
                                          </select>

                                          <button
                                            onClick={() => handleAssignVolunteer(incident._id)}
                                            disabled={
                                              isAssigning ||
                                              !selectedVolunteers[incident._id]
                                            }
                                            className="flex items-center justify-center gap-2 bg-[#7b1835] hover:bg-[#5b0920] text-white px-5 py-3 rounded-lg text-sm font-semibold disabled:opacity-50"
                                          >
                                            <UserPlus size={17} />
                                            {isAssigning ? "Assigning..." : "Assign Volunteer"}
                                          </button>

                                        </div>
                                      )}

                                    </div>
                                  )}

                                  {/* EXISTING ASSIGNMENTS */}
                                  <div className="border-t border-gray-100 pt-5">

                                    <h6 className="font-bold text-[#5b0920] mb-3">
                                      Assigned Volunteers
                                    </h6>

                                    {assignmentList.length === 0 ? (
                                      <p className="text-sm text-gray-500 bg-gray-50 rounded-lg p-4">
                                        No volunteers have been assigned to this incident yet.
                                      </p>
                                    ) : (
                                      <div className="space-y-3">

                                        {assignmentList.map(assignment => {
                                          const responder =
                                            assignment.responder || {};

                                          const responderUser =
                                            responder.user || responder;

                                          return (
                                            <div
                                              key={assignment._id}
                                              className="border border-gray-200 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                                            >

                                              <div className="flex items-center gap-3 min-w-0">

                                                <div className="w-10 h-10 rounded-full bg-pink-50 text-[#91385d] flex items-center justify-center shrink-0">
                                                  <UserRound size={20} />
                                                </div>

                                                <div className="min-w-0">
                                                  <p className="font-semibold text-sm text-[#5b0920]">
                                                    {responderUser.fullName || "Volunteer"}
                                                  </p>

                                                  <p className="text-xs text-gray-500 mt-1 break-all">
                                                    {responderUser.phoneNumber || responderUser.email || "Contact unavailable"}
                                                  </p>
                                                </div>

                                              </div>

                                              <AssignmentStatusBadge status={assignment.status} />

                                            </div>
                                          );
                                        })}

                                      </div>
                                    )}

                                  </div>

                                  <button
                                    onClick={() => loadIncidentAssignments(incident._id)}
                                    className="mt-4 flex items-center gap-2 text-sm font-semibold text-[#91385d] hover:bg-pink-50 px-3 py-2 rounded-lg"
                                  >
                                    <RefreshCw size={15} />
                                    Refresh Assignments
                                  </button>

                                </>
                              )}

                            </div>
                          )}

                        </div>

                        {/* INCIDENT RESPONSE TIMELINE */}
                        {(incident.acknowledgedAt || incident.resolvedAt) && (
                          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">

                            {incident.acknowledgedAt && (
                              <div className="p-3 rounded-lg bg-blue-50">
                                <p className="text-xs text-blue-700 font-semibold">
                                  ACKNOWLEDGED AT
                                </p>

                                <p className="text-sm text-gray-700 mt-1">
                                  {formatDate(incident.acknowledgedAt)}
                                </p>
                              </div>
                            )}

                            {incident.resolvedAt && (
                              <div className="p-3 rounded-lg bg-green-50">
                                <p className="text-xs text-green-700 font-semibold">
                                  RESOLVED AT
                                </p>

                                <p className="text-sm text-gray-700 mt-1">
                                  {formatDate(incident.resolvedAt)}
                                </p>
                              </div>
                            )}

                          </div>
                        )}

                        {/* RESOLUTION INFORMATION */}
                        {incident.resolutionNote && (
                          <div className="mt-4 p-3 rounded-lg bg-gray-50">
                            <p className="text-xs text-gray-400">
                              Resolution Note
                            </p>

                            <p className="text-sm mt-1">
                              {incident.resolutionNote}
                            </p>
                          </div>
                        )}

                        {/* INCIDENT RESPONSE ACTIONS */}
                        {["active", "acknowledged", "responding"].includes(incident.status) && (
                          <div className="mt-5 pt-4 border-t border-gray-100">

                            <p className="text-xs font-semibold text-gray-400 mb-3">
                              INCIDENT RESPONSE ACTIONS
                            </p>

                            {incident.status === "active" && (
                              <button
                                onClick={() => handleIncidentAction(incident, "acknowledge")}
                                disabled={actionLoading === `incident-${incident._id}`}
                                className="w-full sm:w-auto bg-blue-700 text-white px-5 py-2.5 rounded-lg text-sm font-semibold hover:bg-blue-800 disabled:opacity-50"
                              >
                                {actionLoading === `incident-${incident._id}`
                                  ? "Updating..."
                                  : "Acknowledge Incident"}
                              </button>
                            )}

                            {incident.status === "acknowledged" && (
                              <button
                                onClick={() => handleIncidentAction(incident, "respond")}
                                disabled={actionLoading === `incident-${incident._id}`}
                                className="w-full sm:w-auto bg-amber-600 text-white px-5 py-2.5 rounded-lg text-sm font-semibold hover:bg-amber-700 disabled:opacity-50"
                              >
                                {actionLoading === `incident-${incident._id}`
                                  ? "Updating..."
                                  : "Mark Responding"}
                              </button>
                            )}

                            {incident.status === "responding" && (
                              <button
                                onClick={() => handleIncidentAction(incident, "resolve")}
                                disabled={actionLoading === `incident-${incident._id}`}
                                className="w-full sm:w-auto bg-green-700 text-white px-5 py-2.5 rounded-lg text-sm font-semibold hover:bg-green-800 disabled:opacity-50"
                              >
                                {actionLoading === `incident-${incident._id}`
                                  ? "Updating..."
                                  : "Resolve Incident"}
                              </button>
                            )}

                          </div>
                        )}

                      </div>
                    );
                  })}

                </div>
              )}

            </div>
          </div>
        </section>

        <p className="text-center text-xs text-gray-400 mt-8">
          GOVINDRAKSHA — Every Draupadi deserves a Govind.
        </p>

      </main>
    </div>
  );
}

// STATISTICS CARD
function StatCard({ title, count, icon, color, bg }) {
  return (
    <div className="bg-white border border-pink-100 rounded-2xl p-5 shadow-sm">
      <div className="flex justify-between items-center gap-2">

        <div>
          <p className="text-sm text-gray-500">
            {title}
          </p>

          <h3 className="text-3xl font-bold text-[#5b0920] mt-2">
            {count}
          </h3>
        </div>

        <div className={`${bg} ${color} p-3 sm:p-4 rounded-xl`}>
          {icon}
        </div>

      </div>
    </div>
  );
}

// VOLUNTEER STATUS BADGE
function StatusBadge({ status }) {
  const styles = {
    pending: "bg-amber-50 text-amber-700",
    approved: "bg-green-50 text-green-700",
    rejected: "bg-red-50 text-red-700"
  };

  return (
    <span className={`text-xs font-semibold px-3 py-1.5 rounded-full ${styles[status] || "bg-gray-100 text-gray-600"}`}>
      {status || "Unknown"}
    </span>
  );
}

// INCIDENT STATUS BADGE
function IncidentStatusBadge({ status }) {
  const styles = {
    active: "bg-red-50 text-red-700",
    acknowledged: "bg-blue-50 text-blue-700",
    responding: "bg-amber-50 text-amber-700",
    resolved: "bg-green-50 text-green-700",
    cancelled: "bg-gray-100 text-gray-600"
  };

  return (
    <span className={`text-xs font-semibold px-3 py-1.5 rounded-full ${styles[status] || "bg-gray-100 text-gray-600"}`}>
      {status || "Unknown"}
    </span>
  );
}

// ASSIGNMENT STATUS BADGE
function AssignmentStatusBadge({ status }) {
  const styles = {
    offered: "bg-amber-50 text-amber-700",
    accepted: "bg-green-50 text-green-700",
    declined: "bg-gray-100 text-gray-600",
    responding: "bg-blue-50 text-blue-700",
    completed: "bg-green-100 text-green-800",
    cancelled: "bg-red-50 text-red-700"
  };

  return (
    <span className={`text-xs font-semibold px-3 py-1.5 rounded-full capitalize w-fit ${styles[status] || "bg-gray-100 text-gray-600"}`}>
      {status || "Unknown"}
    </span>
  );
}

// DETAIL ROW
function DetailRow({ icon, text }) {
  return (
    <div className="flex items-center gap-3 min-w-0">
      <span className="text-[#91385d] shrink-0">
        {icon}
      </span>

      <span className="break-all">
        {text || "Not available"}
      </span>
    </div>
  );
}

// LOADING MESSAGE
function LoadingMessage({ message }) {
  return (
    <p className="text-center text-gray-500 py-10">
      {message}
    </p>
  );
}

// ERROR MESSAGE
function ErrorMessage({ message, onRetry }) {
  return (
    <div className="text-center py-10">
      <p className="text-red-600">
        {message}
      </p>

      <button
        onClick={onRetry}
        className="mt-4 text-[#91385d] font-semibold"
      >
        Try Again
      </button>
    </div>
  );
}

// EMPTY MESSAGE
function EmptyMessage({ message }) {
  return (
    <div className="text-center py-10">
      <ClipboardList
        size={40}
        className="mx-auto text-gray-300"
      />

      <p className="text-gray-500 mt-3">
        {message}
      </p>
    </div>
  );
}

// FORMAT DATE
function formatDate(date) {
  if (!date) return "Date unavailable";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Date unavailable";
  }

  return parsedDate.toLocaleString();
}

export default AdminDashboard;
