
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
  Activity,
  Eye,
  Radio,
  UserPlus,
  ChevronDown,
  ChevronUp,
  Search,
  UserCog,
  ShieldCheck,
  FileText,
  BarChart3,
  Download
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

  // INCIDENT REPORTS AND PERFORMANCE ANALYTICS
  const [incidentReports, setIncidentReports] = useState([]);
  const [incidentReportLoading, setIncidentReportLoading] = useState(false);
  const [performanceLoading, setPerformanceLoading] = useState(false);
  const [reportError, setReportError] = useState("");
  const [reportStartDate, setReportStartDate] = useState("");
  const [reportEndDate, setReportEndDate] = useState("");
  const [reportStatus, setReportStatus] = useState("all");
  const [reportIncidentType, setReportIncidentType] = useState("all");
  const [performanceMetrics, setPerformanceMetrics] = useState(null);
  const [monthlyIncidentData, setMonthlyIncidentData] = useState([]);

  // ADMIN USER AND RESPONDER MANAGEMENT
  const [managedUsers, setManagedUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [responders, setResponders] = useState([]);
  const [usersPage, setUsersPage] = useState(1);

  // User filters are applied only when the admin clicks Apply Filters.
  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState("all");
  const [userStatusFilter, setUserStatusFilter] = useState("all");
  const [appliedUserSearch, setAppliedUserSearch] = useState("");
  const [appliedUserRoleFilter, setAppliedUserRoleFilter] = useState("all");
  const [appliedUserStatusFilter, setAppliedUserStatusFilter] = useState("all");
  const [hasAppliedUserFilters, setHasAppliedUserFilters] = useState(false);

  // Responder and volunteer lists remain hidden until their filters are applied.
  const [responderTypeFilter, setResponderTypeFilter] = useState("volunteer");
  const [appliedResponderTypeFilter, setAppliedResponderTypeFilter] = useState("volunteer");
  const [hasAppliedResponderFilter, setHasAppliedResponderFilter] = useState(false);

  const [activeFilter, setActiveFilter] = useState("all");
  const [appliedVolunteerFilter, setAppliedVolunteerFilter] = useState("all");
  const [hasAppliedVolunteerFilter, setHasAppliedVolunteerFilter] = useState(false);

  const [userLoading, setUserLoading] = useState(false);
  const [responderLoading, setResponderLoading] = useState(false);

  const [userError, setUserError] = useState("");
  const [responderError, setResponderError] = useState("");

  const [accountActionLoading, setAccountActionLoading] = useState("");

  // Active incidents are the default view. Historical incidents require an explicit filter.
  const [incidentFilter, setIncidentFilter] = useState("active");
  const [appliedIncidentFilter, setAppliedIncidentFilter] = useState("active");

  const [loading, setLoading] = useState(false);
  const [incidentLoading, setIncidentLoading] = useState(true);
  const [dashboardRefreshing, setDashboardRefreshing] = useState(false);

  const [error, setError] = useState("");
  const [incidentError, setIncidentError] = useState("");

  const [actionLoading, setActionLoading] = useState("");

  const [expandedIncident, setExpandedIncident] = useState(null);
  const [incidentAssignments, setIncidentAssignments] = useState({});

  const [assignmentLoading, setAssignmentLoading] = useState("");
  const [assignmentError, setAssignmentError] = useState("");

  const [expandedSections, setExpandedSections] = useState({
    users: true,
    responders: true,
    volunteers: true,
    incidents: true
  });

  const [usersPerPage] = useState(20);

  // Admin home and section navigation. Each management area opens as its own page.
  const [activePage, setActivePage] = useState("home");

  // ==========================================
  // AUTHORIZATION HEADER
  // ==========================================
  const authHeaders = {
    headers: {
      Authorization: `Bearer ${token}`
    }
  };

  // ==========================================
  // FETCH MANAGED USERS
  // ==========================================
  const fetchManagedUsers = async (searchValue = userSearch) => {
    try {
      setUserLoading(true);
      setUserError("");

      const response = await axios.get(
        "/api/admin/users",
        {
          ...authHeaders,
          params: {
            search: searchValue.trim(),
            page: 1,
            limit: 1000
          }
        }
      );

      setManagedUsers(response.data.users || []);
    } catch (err) {
      setUserError(
        err.response?.data?.message ||
          "Unable to load user accounts."
      );
    } finally {
      setUserLoading(false);
    }
  };

  // ==========================================
  // APPLY / CLEAR USER FILTERS
  // ==========================================
  const handleApplyUserFilters = async () => {
    setAppliedUserSearch(userSearch);
    setAppliedUserRoleFilter(userRoleFilter);
    setAppliedUserStatusFilter(userStatusFilter);
    setUsersPage(1);
    setHasAppliedUserFilters(true);
    await fetchManagedUsers(userSearch);
  };

  const handleClearUserFilters = () => {
    setUserSearch("");
    setUserRoleFilter("all");
    setUserStatusFilter("all");
    setAppliedUserSearch("");
    setAppliedUserRoleFilter("all");
    setAppliedUserStatusFilter("all");
    setManagedUsers([]);
    setUsersPage(1);
    setHasAppliedUserFilters(false);
    setUserError("");
  };

  // ==========================================
  // APPLY / CLEAR RESPONDER FILTER
  // ==========================================
  const handleApplyResponderFilter = async () => {
    setAppliedResponderTypeFilter(responderTypeFilter);
    setHasAppliedResponderFilter(true);
    await fetchResponders();
  };

  const handleClearResponderFilter = () => {
    setResponderTypeFilter("volunteer");
    setAppliedResponderTypeFilter("volunteer");
    setResponders([]);
    setHasAppliedResponderFilter(false);
    setResponderError("");
  };

  // ==========================================
  // APPLY / CLEAR VOLUNTEER FILTER
  // ==========================================
  const handleApplyVolunteerFilter = async () => {
    setAppliedVolunteerFilter(activeFilter);
    setHasAppliedVolunteerFilter(true);
    await fetchVolunteers();
  };

  const handleClearVolunteerFilter = () => {
    setActiveFilter("all");
    setAppliedVolunteerFilter("all");
    setVolunteers([]);
    setHasAppliedVolunteerFilter(false);
    setError("");
  };

  // ==========================================
  // APPLY INCIDENT FILTER
  // ==========================================
  const handleApplyIncidentFilter = () => {
    setAppliedIncidentFilter(incidentFilter);
    setExpandedIncident(null);
  };

  // ==========================================
  // FETCH RESPONDERS
  // ==========================================
  const fetchResponders = async () => {
    try {
      setResponderLoading(true);
      setResponderError("");

      const response = await axios.get(
        "/api/admin/responders",
        authHeaders
      );

      setResponders(response.data.responders || []);
    } catch (err) {
      setResponderError(
        err.response?.data?.message ||
          "Unable to load responder records."
      );
    } finally {
      setResponderLoading(false);
    }
  };

  // ==========================================
  // FETCH VOLUNTEERS
  // ==========================================
  const fetchVolunteers = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await axios.get(
        "/api/admin/volunteers",
        authHeaders
      );

      setVolunteers(response.data.volunteers || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load volunteers."
      );
    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // FETCH INCIDENTS
  // ==========================================
  const fetchIncidents = async () => {
    try {
      setIncidentLoading(true);
      setIncidentError("");

      const response = await axios.get(
        "/api/admin/incidents",
        authHeaders
      );

      setIncidents(response.data.incidents || []);
    } catch (err) {
      setIncidentError(
        err.response?.data?.message ||
          "Unable to load incidents."
      );
    } finally {
      setIncidentLoading(false);
    }
  };

  // ==========================================
  // DASHBOARD REFRESH
  // ==========================================
  const handleDashboardRefresh = async () => {
    setDashboardRefreshing(true);

    try {
      await Promise.all([
        fetchIncidents(),
        ...(hasAppliedUserFilters
          ? [fetchManagedUsers(appliedUserSearch)]
          : []),
        ...(hasAppliedResponderFilter ? [fetchResponders()] : []),
        ...(hasAppliedVolunteerFilter ? [fetchVolunteers()] : [])
      ]);

      if (expandedIncident) {
        await fetchIncidentAssignments(expandedIncident);
      }
    } finally {
      setDashboardRefreshing(false);
    }
  };

  // Refresh only the emergency incident monitoring section.
  const handleIncidentRefresh = async () => {
    await fetchIncidents();

    if (expandedIncident) {
      await fetchIncidentAssignments(expandedIncident);
    }
  };

  // ==========================================
  // FETCH INCIDENT REPORTS
  // ==========================================
  const fetchIncidentReports = async () => {
    try {
      setIncidentReportLoading(true);
      setReportError("");
      const response = await axios.get("/api/admin/reports/incidents", {
        ...authHeaders,
        params: {
          ...(reportStartDate ? { startDate: reportStartDate } : {}),
          ...(reportEndDate ? { endDate: reportEndDate } : {}),
          status: reportStatus,
          incidentType: reportIncidentType
        }
      });
      setIncidentReports(response.data.reports || []);
    } catch (err) {
      setReportError(err.response?.data?.message || "Unable to generate incident reports.");
    } finally {
      setIncidentReportLoading(false);
    }
  };

  // ==========================================
  // FETCH PERFORMANCE ANALYTICS
  // ==========================================
  const fetchPerformanceAnalytics = async () => {
    try {
      setPerformanceLoading(true);
      setReportError("");
      const response = await axios.get("/api/admin/reports/performance", authHeaders);
      setPerformanceMetrics(response.data.metrics || null);
      setMonthlyIncidentData(response.data.monthlyIncidents || []);
    } catch (err) {
      setReportError(err.response?.data?.message || "Unable to load performance analytics.");
    } finally {
      setPerformanceLoading(false);
    }
  };

  const loadReportsPage = async () => {
    await Promise.all([fetchIncidentReports(), fetchPerformanceAnalytics()]);
  };

  // ==========================================
  // EXPORT FILTERED INCIDENT REPORTS AS CSV
  // ==========================================
  const exportIncidentReportsCSV = () => {
    if (!incidentReports.length) return;
    const escapeCSV = (value) => {
      const text = value === null || value === undefined ? "" : String(value);
      return `"${text.replaceAll('"', '""')}"`;
    };
    const rows = [
      ["Incident Number", "Incident Type", "Incident Date", "Reported By", "Woman Phone", "Status", "Assigned Volunteer", "Volunteer Phone", "First Accepted At", "Response Time (Minutes)", "Resolution Date", "Resolution Note"],
      ...incidentReports.map((incident) => [
        incident.incidentNumber || incident._id,
        incident.incidentType === "manual_emergency" ? "Manual Emergency" : "SOS",
        incident.startedAt || incident.createdAt,
        incident.user?.fullName || "",
        incident.user?.phoneNumber || "",
        incident.status || "",
        incident.assignedVolunteerName || "",
        incident.assignedVolunteerPhone || "",
        incident.firstAcceptedAt || "",
        incident.responseTimeMinutes ?? "",
        incident.resolutionDate || "",
        incident.resolutionNote || ""
      ])
    ];
    const csv = rows.map((row) => row.map(escapeCSV).join(",")).join("\r\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `govindraksha-incident-reports-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // ==========================================
  // INITIAL DATA FETCH
  // ==========================================
  useEffect(() => {
    if (!token || user?.role !== "admin") {
      navigate("/login");
      return;
    }

    fetchIncidents();
  }, []);

  // ==========================================
  // FILTER MANAGED USERS
  // ==========================================
  const filteredManagedUsers = useMemo(() => {
    return managedUsers.filter((account) => {
      const searchValue = appliedUserSearch.trim().toLowerCase();

      const matchesSearch =
        !searchValue ||
        account.fullName?.toLowerCase().includes(searchValue) ||
        account.email?.toLowerCase().includes(searchValue) ||
        account.phoneNumber?.toLowerCase().includes(searchValue);

      const matchesRole =
        appliedUserRoleFilter === "all" ||
        account.role === appliedUserRoleFilter;

      const matchesStatus =
        appliedUserStatusFilter === "all" ||
        (appliedUserStatusFilter === "active" && account.isActive) ||
        (appliedUserStatusFilter === "inactive" && !account.isActive);

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [
    managedUsers,
    appliedUserSearch,
    appliedUserRoleFilter,
    appliedUserStatusFilter
  ]);

  const usersTotalPages = Math.ceil(
    filteredManagedUsers.length / usersPerPage
  );

  const paginatedManagedUsers = filteredManagedUsers.slice(
    (usersPage - 1) * usersPerPage,
    usersPage * usersPerPage
  );

  // ==========================================
  // FILTER RESPONDERS
  // ==========================================
  const filteredResponders = responders.filter((responder) => {
    return responder.responderType === appliedResponderTypeFilter;
  });

  // ==========================================
  // FILTER VOLUNTEERS
  // ==========================================
  const filteredVolunteers = volunteers.filter((volunteer) => {
    if (appliedVolunteerFilter === "all") return true;

    return volunteer.verificationStatus === appliedVolunteerFilter;
  });

  // ==========================================
  // FILTER INCIDENTS
  // ==========================================
  const filteredIncidents = incidents.filter((incident) => {
    const status = incident.status || "active";

    if (appliedIncidentFilter === "active") {
      return ["active", "acknowledged", "responding"].includes(status);
    }

    if (appliedIncidentFilter === "all") return true;

    return status === appliedIncidentFilter;
  });

  // ==========================================
  // FORMAT DATE
  // ==========================================
  const formatDate = (date) => {
    if (!date) return "Not available";

    return new Date(date).toLocaleString();
  };

  // ==========================================
  // GET RESPONDER NAME
  // ==========================================
  const getResponderName = (responder) => {
    return (
      responder?.fullName ||
      responder?.user?.fullName ||
      responder?.organizationName ||
      "Unknown responder"
    );
  };

  // ==========================================
  // GET USER DISPLAY NAME
  // ==========================================
  const getUserName = (account) => {
    return (
      account?.fullName ||
      account?.name ||
      "Unknown user"
    );
  };

  // ==========================================
  // UPDATE USER ACCOUNT STATUS
  // ==========================================
  const handleUserStatusChange = async (account) => {
    const action = account.isActive ? "deactivate" : "activate";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} this account?`
    );

    if (!confirmed) return;

    try {
      setAccountActionLoading(account._id);
      setUserError("");

      await axios.patch(
        `/api/admin/users/${account._id}/status`,
        {
          isActive: !account.isActive
        },
        authHeaders
      );

      await fetchManagedUsers(appliedUserSearch);
    } catch (err) {
      setUserError(
        err.response?.data?.message ||
          "Unable to update account status."
      );
    } finally {
      setAccountActionLoading("");
    }
  };

  // ==========================================
  // APPROVE VOLUNTEER
  // ==========================================
  const handleApproveVolunteer = async (volunteerId) => {
    try {
      setActionLoading(volunteerId);
      setError("");

      await axios.put(
        `/api/admin/volunteers/${volunteerId}/approve`,
        {},
        authHeaders
      );

      await fetchVolunteers();
      await fetchResponders();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to approve volunteer."
      );
    } finally {
      setActionLoading("");
    }
  };

  // ==========================================
  // REJECT VOLUNTEER
  // ==========================================
  const handleRejectVolunteer = async (volunteerId) => {
    const confirmed = window.confirm(
      "Are you sure you want to reject this volunteer?"
    );

    if (!confirmed) return;

    try {
      setActionLoading(volunteerId);
      setError("");

      await axios.put(
        `/api/admin/volunteers/${volunteerId}/reject`,
        {},
        authHeaders
      );

      await fetchVolunteers();
      await fetchResponders();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to reject volunteer."
      );
    } finally {
      setActionLoading("");
    }
  };

  // ==========================================
  // UPDATE INCIDENT STATUS
  // ==========================================
  const handleIncidentStatusChange = async (
    incidentId,
    status
  ) => {
    const actionRoutes = {
      acknowledged: "acknowledge",
      responding: "respond",
      resolved: "resolve",
    };

    const action = actionRoutes[status];

    if (!action) {
      setIncidentError("Invalid incident status action.");
      return;
    }

    try {
      setActionLoading(incidentId);
      setIncidentError("");

      await axios.put(
        `/api/admin/incidents/${incidentId}/${action}`,
        status === "resolved" ? { resolutionNote: "" } : {},
        authHeaders
      );

      await fetchIncidents();
    } catch (err) {
      console.error(
        "Incident status update error:",
        err.response?.data || err
      );

      setIncidentError(
        err.response?.data?.message ||
          "Unable to update incident status."
      );
    } finally {
      setActionLoading("");
    }
  };

  // ==========================================
  // FETCH INCIDENT ASSIGNMENTS
  // ==========================================
  const fetchIncidentAssignments = async (incidentId) => {
    try {
      setAssignmentLoading(incidentId);
      setAssignmentError("");

      const response = await axios.get(
        `/api/assignments/incidents/${incidentId}`,
        authHeaders
      );

      setIncidentAssignments((previous) => ({
        ...previous,
        [incidentId]: response.data.assignments || []
      }));
    } catch (err) {
      setAssignmentError(
        err.response?.data?.message ||
          "Unable to load incident assignments."
      );
    } finally {
      setAssignmentLoading("");
    }
  };

  // ==========================================
  // TOGGLE INCIDENT DETAILS
  // ==========================================
  const toggleIncidentDetails = async (incidentId) => {
    if (expandedIncident === incidentId) {
      setExpandedIncident(null);
      return;
    }

    setExpandedIncident(incidentId);

    if (!incidentAssignments[incidentId]) {
      await fetchIncidentAssignments(incidentId);
    }
  };

  // ==========================================
  // TOGGLE DASHBOARD SECTIONS
  // ==========================================
  const toggleSection = (section) => {
    setExpandedSections((previous) => ({
      ...previous,
      [section]: !previous[section]
    }));
  };

  // ==========================================
  // LOGOUT
  // ==========================================
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    navigate("/login");
  };

  // ==========================================
  // RETURN DASHBOARD
  // ==========================================
  return (
    <div className="min-h-screen bg-gray-50">

      <BrandHeader />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">

        {/* ======================================
            ADMIN DASHBOARD HEADER
        ====================================== */}
        <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">

          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
              Admin Dashboard
            </h1>

            <p className="text-sm text-gray-500 mt-1">
              Manage users, responders, volunteers and emergency incidents.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activePage !== "home" && (
              <button
                type="button"
                onClick={() => setActivePage("home")}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
              >
                <ChevronDown size={16} className="rotate-90" />
                Back to Dashboard
              </button>
            )}

            <button
              type="button"
              onClick={handleDashboardRefresh}
              disabled={dashboardRefreshing}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw
                size={16}
                className={dashboardRefreshing ? "animate-spin" : ""}
              />
              {dashboardRefreshing ? "Refreshing..." : "Refresh Dashboard"}
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-100"
            >
              <LogOut size={16} />
              Logout
            </button>
          </div>

        </section>

        {/* ======================================
            ADMIN DASHBOARD NAVIGATION CARDS
        ====================================== */}
        {activePage === "home" && (
          <section aria-label="Admin dashboard sections" className="space-y-5">
            <div>
              <h2 className="text-lg font-bold text-gray-900">Admin Workspace</h2>
              <p className="mt-1 text-sm text-gray-500">Choose a section to manage and view its details.</p>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <button type="button" onClick={() => setActivePage("incidents")} className="group min-h-44 rounded-2xl border border-red-200 bg-gradient-to-br from-red-50 to-white p-5 text-left shadow-sm transition duration-200 hover:-translate-y-1 hover:border-red-300 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-red-300 focus:ring-offset-2 sm:min-h-48 sm:p-6">
                <div className="flex items-start justify-between gap-4"><div className="rounded-xl bg-red-100 p-3 text-red-700"><Radio size={26} /></div><span className="rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-700">Priority</span></div>
                <h3 className="mt-5 text-lg font-bold text-gray-900 sm:text-xl">Emergency Incident Monitoring</h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-600">Monitor emergency alerts, accepted volunteers, live locations and response progress.</p>
                <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-red-700">Open incident monitoring <span aria-hidden="true">→</span></span>
              </button>
              <button type="button" onClick={() => setActivePage("volunteers")} className="group min-h-44 rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-white p-5 text-left shadow-sm transition duration-200 hover:-translate-y-1 hover:border-amber-300 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-amber-300 focus:ring-offset-2 sm:min-h-48 sm:p-6">
                <div className="w-fit rounded-xl bg-amber-100 p-3 text-amber-700"><ShieldCheck size={26} /></div>
                <h3 className="mt-5 text-lg font-bold text-gray-900 sm:text-xl">Volunteer Verification</h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-600">Review volunteer applications and approve or reject verification requests.</p>
                <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-amber-700">Open volunteer verification <span aria-hidden="true">→</span></span>
              </button>
              <button type="button" onClick={() => setActivePage("users")} className="group min-h-44 rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-50 to-white p-5 text-left shadow-sm transition duration-200 hover:-translate-y-1 hover:border-blue-300 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-blue-300 focus:ring-offset-2 sm:min-h-48 sm:p-6">
                <div className="w-fit rounded-xl bg-blue-100 p-3 text-blue-700"><Users size={26} /></div>
                <h3 className="mt-5 text-lg font-bold text-gray-900 sm:text-xl">User Management</h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-600">Search, filter and manage registered women and volunteer accounts.</p>
                <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-blue-700">Open user management <span aria-hidden="true">→</span></span>
              </button>
              <button type="button" onClick={() => setActivePage("responders")} className="group min-h-44 rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50 to-white p-5 text-left shadow-sm transition duration-200 hover:-translate-y-1 hover:border-indigo-300 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:ring-offset-2 sm:min-h-48 sm:p-6">
                <div className="w-fit rounded-xl bg-indigo-100 p-3 text-indigo-700"><Building2 size={26} /></div>
                <h3 className="mt-5 text-lg font-bold text-gray-900 sm:text-xl">Responder Management</h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-600">View and filter volunteer, rescue organization and authorized responder records.</p>
                <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-indigo-700">Open responder management <span aria-hidden="true">→</span></span>
              </button>
              <button type="button" onClick={() => { setActivePage("reports"); loadReportsPage(); }} className="group min-h-44 rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-white p-5 text-left shadow-sm transition duration-200 hover:-translate-y-1 hover:border-emerald-300 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-emerald-300 focus:ring-offset-2 sm:min-h-48 sm:p-6">
                <div className="w-fit rounded-xl bg-emerald-100 p-3 text-emerald-700"><BarChart3 size={26} /></div>
                <h3 className="mt-5 text-lg font-bold text-gray-900 sm:text-xl">Reports & Performance</h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-600">Generate incident reports, export CSV files and review organization performance metrics.</p>
                <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-emerald-700">Open reports and analytics <span aria-hidden="true">→</span></span>
              </button>
            </div>
          </section>
        )}

        {/* ======================================
            USER MANAGEMENT
        ====================================== */}
        {activePage === "users" && (
          <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">

          <button
            type="button"
            onClick={() => toggleSection("users")}
            className="flex w-full items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-blue-50 p-3 text-blue-700">
                <Users size={22} />
              </div>

              <div className="text-left">
                <h2 className="text-lg font-bold text-gray-900">
                  User Management
                </h2>

                <p className="text-sm text-gray-500">
                  Manage registered women and volunteers.
                </p>
              </div>
            </div>

            {expandedSections.users ? (
              <ChevronUp size={20} />
            ) : (
              <ChevronDown size={20} />
            )}
          </button>

          {expandedSections.users && (
            <div className="mt-6">

              {/* USER SEARCH AND FILTERS */}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">

                <div className="relative">
                  <Search
                    size={17}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  />

                  <input
                    type="text"
                    value={userSearch}
                    onChange={(event) => {
                      setUserSearch(event.target.value);
                      setUsersPage(1);
                    }}
                    placeholder="Search name, email or phone"
                    className="w-full rounded-lg border border-gray-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-400"
                  />
                </div>

                <select
                  value={userRoleFilter}
                  onChange={(event) => {
                    setUserRoleFilter(event.target.value);
                    setUsersPage(1);
                  }}
                  className="rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400"
                >
                  <option value="all">All Account Types</option>
                  <option value="woman">Women</option>
                  <option value="volunteer">Volunteers</option>
                </select>

                <select
                  value={userStatusFilter}
                  onChange={(event) => {
                    setUserStatusFilter(event.target.value);
                    setUsersPage(1);
                  }}
                  className="rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400"
                >
                  <option value="all">All Account Statuses</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>

              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleApplyUserFilters}
                  disabled={userLoading}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
                >
                  <Search size={15} />
                  Apply Filters
                </button>

                <button
                  type="button"
                  onClick={handleClearUserFilters}
                  disabled={userLoading}
                  className="rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
                >
                  Clear Filters
                </button>
              </div>

              {/* USER ERROR */}
              {userError && (
                <div className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  {userError}
                </div>
              )}

              {/* USER LOADING */}
              {!hasAppliedUserFilters ? (
                <div className="mt-5 rounded-xl border border-dashed border-gray-200 bg-gray-50 px-4 py-10 text-center">
                  <Search size={22} className="mx-auto text-gray-400" />
                  <p className="mt-2 text-sm font-semibold text-gray-700">
                    Search or choose filters to view user accounts
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    The complete user list is hidden until you apply a search or filter.
                  </p>
                </div>
              ) : userLoading ? (
                <div className="flex items-center justify-center gap-2 py-10 text-gray-500">
                  <RefreshCw size={18} className="animate-spin" />
                  Loading user accounts...
                </div>
              ) : filteredManagedUsers.length === 0 ? (
                <div className="py-10 text-center text-sm text-gray-500">
                  No user accounts match the applied search or filters.
                </div>
              ) : (
                <div className="mt-5 space-y-3">

                  {paginatedManagedUsers.map((account) => (
                    <div
                      key={account._id}
                      className="flex flex-col gap-4 rounded-xl border border-gray-100 p-4 lg:flex-row lg:items-center lg:justify-between"
                    >

                      <div className="flex min-w-0 items-start gap-3">

                        <div className="rounded-full bg-gray-100 p-3 text-gray-600">
                          <UserRound size={20} />
                        </div>

                        <div className="min-w-0">

                          <h3 className="break-words font-semibold text-gray-900">
                            {account.fullName || "Unnamed User"}
                          </h3>

                          <p className="mt-1 break-all text-sm text-gray-500">
                            {account.email || "No email"}
                          </p>

                          <p className="mt-1 text-sm text-gray-500">
                            {account.phoneNumber || "No phone number"}
                          </p>

                          <div className="mt-2 flex flex-wrap gap-2">

                            <span className="rounded-full bg-purple-50 px-2.5 py-1 text-xs font-semibold text-purple-700">
                              {account.role === "woman" ? "Woman" : "Volunteer"}
                            </span>

                            <span
                              className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                                account.isActive
                                  ? "bg-green-50 text-green-700"
                                  : "bg-red-50 text-red-700"
                              }`}
                            >
                              {account.isActive ? "Active" : "Inactive"}
                            </span>

                          </div>

                        </div>

                      </div>

                      <div className="flex flex-wrap items-center gap-2 lg:justify-end">

                        <button
                          type="button"
                          onClick={() => setSelectedUser(account)}
                          className="inline-flex items-center justify-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm font-semibold text-blue-700 transition hover:bg-blue-100"
                        >
                          <Eye size={15} />
                          View Details
                        </button>

                        <button
                          type="button"
                          onClick={() => handleUserStatusChange(account)}
                          disabled={accountActionLoading === account._id}
                          className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition disabled:opacity-50 ${
                            account.isActive
                              ? "bg-red-50 text-red-700 hover:bg-red-100"
                              : "bg-green-50 text-green-700 hover:bg-green-100"
                          }`}
                        >
                          {accountActionLoading === account._id ? (
                            <RefreshCw size={15} className="animate-spin" />
                          ) : account.isActive ? (
                            <XCircle size={15} />
                          ) : (
                            <CheckCircle size={15} />
                          )}

                          {account.isActive ? "Deactivate" : "Activate"}
                        </button>

                      </div>

                    </div>
                  ))}

                </div>
              )}

              {/* USER PAGINATION */}
              {hasAppliedUserFilters && !userLoading && filteredManagedUsers.length > usersPerPage && (
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3">

                  <p className="text-sm text-gray-500">
                    Page {usersPage} of {usersTotalPages}
                  </p>

                  <div className="flex items-center gap-2">

                    <button
                      type="button"
                      disabled={usersPage === 1}
                      onClick={() => setUsersPage((page) => page - 1)}
                      className="rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Previous
                    </button>

                    <button
                      type="button"
                      disabled={usersPage >= usersTotalPages}
                      onClick={() => setUsersPage((page) => page + 1)}
                      className="rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Next
                    </button>

                  </div>

                </div>
              )}

            </div>
          )}

        </section>
        )}

        {/* ======================================
            RESPONDER MANAGEMENT
        ====================================== */}
        {activePage === "responders" && (
          <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">

          <button
            type="button"
            onClick={() => toggleSection("responders")}
            className="flex w-full items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-indigo-50 p-3 text-indigo-700">
                <Building2 size={22} />
              </div>

              <div className="text-left">
                <h2 className="text-lg font-bold text-gray-900">
                  Responder Management
                </h2>

                <p className="text-sm text-gray-500">
                  View registered responder records.
                </p>
              </div>
            </div>

            {expandedSections.responders ? (
              <ChevronUp size={20} />
            ) : (
              <ChevronDown size={20} />
            )}
          </button>

          {expandedSections.responders && (
            <div className="mt-6">

              <div className="mb-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <select
                    value={responderTypeFilter}
                    onChange={(event) =>
                      setResponderTypeFilter(event.target.value)
                    }
                    className="w-full max-w-sm rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400"
                  >
                    <option value="volunteer">Volunteers</option>
                    <option value="rescue_organization">
                      Rescue Organizations
                    </option>
                    <option value="authorized_official">
                      Authorized Officials
                    </option>
                  </select>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleApplyResponderFilter}
                      disabled={responderLoading}
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
                    >
                      <Search size={15} />
                      Apply Filter
                    </button>

                    <button
                      type="button"
                      onClick={handleClearResponderFilter}
                      disabled={responderLoading}
                      className="rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
                    >
                      Clear Filter
                    </button>
                  </div>
                </div>
              </div>

              {responderError && (
                <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  {responderError}
                </div>
              )}

              {!hasAppliedResponderFilter ? (
                <div className="mt-5 rounded-xl border border-dashed border-gray-200 bg-gray-50 px-4 py-10 text-center">
                  <Search size={22} className="mx-auto text-gray-400" />
                  <p className="mt-2 text-sm font-semibold text-gray-700">
                    Choose a responder type and apply the filter to view records
                  </p>
                </div>
              ) : responderLoading ? (
                <div className="flex items-center justify-center gap-2 py-8 text-gray-500">
                  <RefreshCw size={18} className="animate-spin" />
                  Loading responders...
                </div>
              ) : filteredResponders.length === 0 ? (
                <div className="py-8 text-center text-sm text-gray-500">
                  No responder records found.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">

                  {filteredResponders.map((responder) => (
                    <div
                      key={responder._id}
                      className="rounded-xl border border-gray-100 p-4"
                    >

                      <div className="flex items-start gap-3">

                        <div className="rounded-full bg-indigo-50 p-3 text-indigo-700">
                          <UserCog size={20} />
                        </div>

                        <div className="min-w-0 flex-1">

                          <h3 className="break-words font-semibold text-gray-900">
                            {getResponderName(responder)}
                          </h3>

                          <p className="mt-1 break-all text-sm text-gray-500">
                            {responder.user?.email || responder.email || "No email"}
                          </p>

                          <p className="mt-1 text-sm text-gray-500">
                            {responder.user?.phoneNumber ||
                              responder.phoneNumber ||
                              "No phone number"}
                          </p>

                          <div className="mt-3 flex flex-wrap gap-2">

                            <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                              {responder.responderType?.replaceAll("_", " ") ||
                                "Responder"}
                            </span>

                            <span
                              className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                                responder.user?.isActive
                                  ? "bg-green-50 text-green-700"
                                  : "bg-gray-100 text-gray-600"
                              }`}
                            >
                              {responder.user?.isActive ? "Active" : "Inactive"}
                            </span>

                          </div>

                        </div>

                      </div>

                    </div>
                  ))}

                </div>
              )}

            </div>
          )}

        </section>
        )}

        {/* ======================================
            VOLUNTEER VERIFICATION
        ====================================== */}
        {activePage === "volunteers" && (
          <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">

          <button
            type="button"
            onClick={() => toggleSection("volunteers")}
            className="flex w-full items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-green-50 p-3 text-green-700">
                <ShieldCheck size={22} />
              </div>

              <div className="text-left">
                <h2 className="text-lg font-bold text-gray-900">
                  Volunteer Verification
                </h2>

                <p className="text-sm text-gray-500">
                  Review and verify volunteer applications.
                </p>
              </div>
            </div>

            {expandedSections.volunteers ? (
              <ChevronUp size={20} />
            ) : (
              <ChevronDown size={20} />
            )}
          </button>

          {expandedSections.volunteers && (
            <div className="mt-6">

              <div className="mb-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <select
                    value={activeFilter}
                    onChange={(event) => setActiveFilter(event.target.value)}
                    className="w-full max-w-sm rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400"
                  >
                    <option value="all">All Volunteers</option>
                    <option value="pending">Pending</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                  </select>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleApplyVolunteerFilter}
                      disabled={loading}
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
                    >
                      <Search size={15} />
                      Apply Filter
                    </button>

                    <button
                      type="button"
                      onClick={handleClearVolunteerFilter}
                      disabled={loading}
                      className="rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
                    >
                      Clear Filter
                    </button>
                  </div>
                </div>
              </div>

              {error && (
                <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              {!hasAppliedVolunteerFilter ? (
                <div className="mt-5 rounded-xl border border-dashed border-gray-200 bg-gray-50 px-4 py-10 text-center">
                  <Search size={22} className="mx-auto text-gray-400" />
                  <p className="mt-2 text-sm font-semibold text-gray-700">
                    Choose a verification status and apply the filter to view applications
                  </p>
                </div>
              ) : loading ? (
                <div className="flex items-center justify-center gap-2 py-8 text-gray-500">
                  <RefreshCw size={18} className="animate-spin" />
                  Loading volunteers...
                </div>
              ) : filteredVolunteers.length === 0 ? (
                <div className="py-8 text-center text-sm text-gray-500">
                  No volunteers found.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">

                  {filteredVolunteers.map((volunteer) => (
                    <div
                      key={volunteer._id}
                      className="rounded-xl border border-gray-100 p-4"
                    >

                      <div className="flex items-start justify-between gap-3">

                        <div className="min-w-0">

                          <h3 className="break-words font-semibold text-gray-900">
                            {volunteer.fullName ||
                              volunteer.user?.fullName ||
                              "Unnamed Volunteer"}
                          </h3>

                          <p className="mt-1 break-all text-sm text-gray-500">
                            {volunteer.email ||
                              volunteer.user?.email ||
                              "No email"}
                          </p>

                          <p className="mt-1 text-sm text-gray-500">
                            {volunteer.phoneNumber ||
                              volunteer.user?.phoneNumber ||
                              "No phone number"}
                          </p>

                          <p className="mt-2 text-xs text-gray-400">
                            Applied: {formatDate(volunteer.createdAt)}
                          </p>

                        </div>

                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                            volunteer.verificationStatus === "approved"
                              ? "bg-green-50 text-green-700"
                              : volunteer.verificationStatus === "rejected"
                              ? "bg-red-50 text-red-700"
                              : "bg-yellow-50 text-yellow-700"
                          }`}
                        >
                          {volunteer.verificationStatus || "pending"}
                        </span>

                      </div>

                      {volunteer.verificationStatus === "pending" && (
                        <div className="mt-4 flex flex-wrap gap-2">

                          <button
                            type="button"
                            onClick={() =>
                              handleApproveVolunteer(volunteer._id)
                            }
                            disabled={actionLoading === volunteer._id}
                            className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-green-700 disabled:opacity-50"
                          >
                            {actionLoading === volunteer._id ? (
                              <RefreshCw
                                size={15}
                                className="animate-spin"
                              />
                            ) : (
                              <CheckCircle size={15} />
                            )}
                            Approve
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              handleRejectVolunteer(volunteer._id)
                            }
                            disabled={actionLoading === volunteer._id}
                            className="inline-flex items-center gap-2 rounded-lg bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
                          >
                            <XCircle size={15} />
                            Reject
                          </button>

                        </div>
                      )}

                    </div>
                  ))}

                </div>
              )}

            </div>
          )}

        </section>
        )}

        {/* ======================================
            INCIDENT MONITORING
        ====================================== */}
        {activePage === "incidents" && (
          <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={() => toggleSection("incidents")}
              className="flex min-w-0 flex-1 items-center justify-between gap-3 text-left"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="rounded-xl bg-red-50 p-3 text-red-700">
                  <Radio size={22} />
                </div>

                <div className="text-left">
                  <h2 className="text-lg font-bold text-gray-900">
                    Emergency Incident Monitoring
                  </h2>

                  <p className="text-sm text-gray-500">
                    Monitor emergency alerts and coordinate response.
                  </p>
                </div>
              </div>

              {expandedSections.incidents ? (
                <ChevronUp size={20} />
              ) : (
                <ChevronDown size={20} />
              )}
            </button>

            <button
              type="button"
              onClick={handleIncidentRefresh}
              disabled={incidentLoading || assignmentLoading !== ""}
              className="inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60 sm:self-center"
            >
              <RefreshCw
                size={16}
                className={incidentLoading ? "animate-spin" : ""}
              />
              Refresh Incidents
            </button>
          </div>

          {expandedSections.incidents && (
            <div className="mt-6">

              <div className="mb-4">
                <select
                  value={incidentFilter}
                  onChange={(event) => setIncidentFilter(event.target.value)}
                  className="w-full max-w-sm rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-blue-400"
                >
                  <option value="active">Active (Active, Acknowledged, Responding)</option>
                  <option value="resolved">Resolved</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="all">All Incidents</option>
                </select>

                <button
                  type="button"
                  onClick={handleApplyIncidentFilter}
                  className="mt-3 inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700"
                >
                  <Search size={15} />
                  Apply Filter
                </button>
              </div>

              {incidentError && (
                <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  {incidentError}
                </div>
              )}

              {assignmentError && (
                <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  {assignmentError}
                </div>
              )}

              {incidentLoading ? (
                <div className="flex items-center justify-center gap-2 py-8 text-gray-500">
                  <RefreshCw size={18} className="animate-spin" />
                  Loading incidents...
                </div>
              ) : filteredIncidents.length === 0 ? (
                <div className="py-8 text-center text-sm text-gray-500">
                  {appliedIncidentFilter === "active"
                    ? "There are no active, acknowledged, or responding incidents."
                    : "No incidents found for the selected filter."}
                </div>
              ) : (
                <div className="space-y-4">

                  {filteredIncidents.map((incident) => (
                    <div
                      key={incident._id}
                      className="overflow-hidden rounded-xl border border-gray-100"
                    >

                      <div className="p-4">

                        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">

                          <div className="min-w-0 flex-1">

                            <div className="flex flex-wrap items-center gap-2">

                              <h3 className="font-semibold text-gray-900">
                                Emergency Incident
                              </h3>

                              <span
                                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                                  incident.status === "resolved"
                                    ? "bg-green-50 text-green-700"
                                    : incident.status === "cancelled"
                                    ? "bg-gray-100 text-gray-600"
                                    : incident.status === "responding"
                                    ? "bg-blue-50 text-blue-700"
                                    : incident.status === "acknowledged"
                                    ? "bg-yellow-50 text-yellow-700"
                                    : "bg-red-50 text-red-700"
                                }`}
                              >
                                {incident.status || "active"}
                              </span>

                            </div>

                            <p className="mt-2 text-sm text-gray-600">
                              Reported by:{" "}
                              {getUserName(incident.user)}
                            </p>

                            <p className="mt-1 text-sm text-gray-500">
                              Phone:{" "}
                              {incident.user?.phoneNumber ||
                                "Not available"}
                            </p>

                            <p className="mt-1 text-sm text-gray-500">
                              Reported:{" "}
                              {formatDate(
                                incident.startedAt || incident.createdAt
                              )}
                            </p>

                            {incident.description && (
                              <p className="mt-3 whitespace-pre-wrap break-words text-sm text-gray-700">
                                {incident.description}
                              </p>
                            )}

                            {incident.location && (
                              <p className="mt-2 break-words text-xs text-gray-500">
                                Location:{" "}
                                {typeof incident.location === "string"
                                  ? incident.location
                                  : `${incident.location.latitude ?? ""}, ${
                                      incident.location.longitude ?? ""
                                    }`}
                              </p>
                            )}

                          </div>

                          <div className="flex flex-wrap items-center gap-2">

                            <button
                              type="button"
                              onClick={() =>
                                toggleIncidentDetails(incident._id)
                              }
                              className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                            >
                              {expandedIncident === incident._id ? (
                                <>
                                  <ChevronUp size={15} />
                                  Hide Assignments
                                </>
                              ) : (
                                <>
                                  <ChevronDown size={15} />
                                  View Assignments
                                </>
                              )}
                            </button>

                            {(() => {
                              const nextAction = {
                                active: {
                                  status: "acknowledged",
                                  label: "Acknowledge",
                                  className:
                                    "bg-yellow-50 text-yellow-700 hover:bg-yellow-100",
                                },
                                acknowledged: {
                                  status: "responding",
                                  label: "Mark Responding",
                                  className:
                                    "bg-blue-50 text-blue-700 hover:bg-blue-100",
                                },
                                responding: {
                                  status: "resolved",
                                  label: "Resolve",
                                  className:
                                    "bg-green-50 text-green-700 hover:bg-green-100",
                                },
                              }[incident.status || "active"];

                              if (!nextAction) return null;

                              return (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleIncidentStatusChange(
                                      incident._id,
                                      nextAction.status
                                    )
                                  }
                                  disabled={actionLoading === incident._id}
                                  className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition disabled:opacity-50 ${nextAction.className}`}
                                >
                                  {actionLoading === incident._id ? (
                                    <RefreshCw
                                      size={15}
                                      className="animate-spin"
                                    />
                                  ) : (
                                    <CheckCircle size={15} />
                                  )}
                                  {nextAction.label}
                                </button>
                              );
                            })()}

                          </div>

                        </div>

                      </div>

                      {/* INCIDENT ASSIGNMENTS */}
                      {expandedIncident === incident._id && (
                        <div className="border-t border-gray-100 bg-gray-50 p-4">

                          <h4 className="mb-3 flex items-center gap-2 font-semibold text-gray-800">
                            <ClipboardList size={17} />
                            Accepted Volunteer
                          </h4>

                          {assignmentLoading === incident._id ? (
                            <div className="flex items-center gap-2 py-4 text-sm text-gray-500">
                              <RefreshCw
                                size={16}
                                className="animate-spin"
                              />
                              Loading accepted volunteer...
                            </div>
                          ) : (
                            (() => {
                              const acceptedAssignments = (
                                incidentAssignments[incident._id] || []
                              ).filter((assignment) =>
                                ["accepted", "responding", "completed"].includes(
                                  String(assignment.status || "").toLowerCase()
                                )
                              );

                              const assignedResponderId =
                                incident.assignedResponder?._id ||
                                incident.assignedResponder;

                              const matchingAssignment = assignedResponderId
                                ? acceptedAssignments.find((assignment) => {
                                    const responderId =
                                      assignment.responder?._id ||
                                      assignment.responder;

                                    return (
                                      responderId &&
                                      String(responderId) ===
                                        String(assignedResponderId)
                                    );
                                  })
                                : null;

                              const activeAssignments = acceptedAssignments.filter(
                                (assignment) =>
                                  ["accepted", "responding"].includes(
                                    String(assignment.status || "").toLowerCase()
                                  )
                              );

                              const completedAssignments = acceptedAssignments
                                .filter(
                                  (assignment) =>
                                    String(assignment.status || "").toLowerCase() ===
                                    "completed"
                                )
                                .sort(
                                  (a, b) =>
                                    new Date(b.completedAt || b.updatedAt || b.createdAt || 0) -
                                    new Date(a.completedAt || a.updatedAt || a.createdAt || 0)
                                );

                              const selectedAssignment =
                                matchingAssignment ||
                                activeAssignments.sort(
                                  (a, b) =>
                                    new Date(b.acceptedAt || b.updatedAt || b.createdAt || 0) -
                                    new Date(a.acceptedAt || a.updatedAt || a.createdAt || 0)
                                )[0] ||
                                completedAssignments[0] ||
                                null;

                              const assignmentStatus = String(
                                selectedAssignment?.status || ""
                              ).toLowerCase();

                              const statusLabel =
                                assignmentStatus === "responding"
                                  ? "Responding"
                                  : assignmentStatus === "completed"
                                  ? "Completed"
                                  : "Accepted";

                              const statusClass =
                                assignmentStatus === "completed"
                                  ? "border-gray-200 bg-gray-100 text-gray-700"
                                  : assignmentStatus === "responding"
                                  ? "border-blue-200 bg-blue-50 text-blue-700"
                                  : "border-green-200 bg-green-50 text-green-700";

                              const responder = selectedAssignment?.responder;

                              const volunteerPhone =
                                responder?.phoneNumber ||
                                responder?.user?.phoneNumber ||
                                "No phone number";

                              return !selectedAssignment ? (
                                <p className="text-sm text-gray-500">
                                  No volunteer has accepted this incident yet.
                                </p>
                              ) : (
                                <div className="rounded-lg border border-gray-200 bg-white p-4">
                                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

                                    <div className="min-w-0">
                                      <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
                                        Accepted Volunteer
                                      </p>

                                      <p className="mt-1 break-words text-sm font-semibold text-gray-800">
                                        {getResponderName(responder)}
                                      </p>

                                      <p className="mt-1 text-sm text-gray-500">
                                        Phone: {volunteerPhone}
                                      </p>
                                    </div>

                                    <span
                                      className={`self-start rounded-full border px-3 py-1 text-xs font-semibold ${statusClass}`}
                                    >
                                      {statusLabel}
                                    </span>

                                  </div>

                                  {(selectedAssignment.acceptedAt ||
                                    selectedAssignment.createdAt) && (
                                    <p className="mt-3 border-t border-gray-100 pt-3 text-xs text-gray-400">
                                      Accepted:{" "}
                                      {formatDate(
                                        selectedAssignment.acceptedAt ||
                                          selectedAssignment.createdAt
                                      )}
                                    </p>
                                  )}

                                  {/* LIVE LOCATION DETAILS */}
                                  {(() => {
                                    const locationDetails =
                                      incident.locationDetails || {};
                                    const womanLocation =
                                      locationDetails.woman || {};
                                    const volunteerLocation =
                                      locationDetails.volunteer || {};
                                    const distanceKm = locationDetails.distanceKm;

                                    const hasCoordinates = (location) =>
                                      location?.available === true &&
                                      Number.isFinite(location.latitude) &&
                                      Number.isFinite(location.longitude);

                                    const renderLocation = (location) =>
                                      `${location.latitude.toFixed(5)}, ${location.longitude.toFixed(5)}`;

                                    return (
                                      <div className="mt-4 border-t border-gray-100 pt-4">
                                        <div className="mb-3 flex items-center gap-2">
                                          <Radio size={16} className="text-indigo-600" />
                                          <h5 className="text-sm font-semibold text-gray-800">
                                            Latest Location Details
                                          </h5>
                                        </div>

                                        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                          <div className="rounded-lg border border-rose-100 bg-rose-50/50 p-3">
                                            <p className="text-xs font-semibold uppercase tracking-wide text-rose-700">
                                              Woman's Location
                                            </p>

                                            {hasCoordinates(womanLocation) ? (
                                              <>
                                                <p className="mt-2 break-all text-sm font-medium text-gray-800">
                                                  {renderLocation(womanLocation)}
                                                </p>
                                                {womanLocation.accuracy !== null &&
                                                  womanLocation.accuracy !== undefined && (
                                                    <p className="mt-1 text-xs text-gray-500">
                                                      Accuracy: ±{Math.round(womanLocation.accuracy)} m
                                                    </p>
                                                  )}
                                                <p className="mt-2 text-xs text-gray-500">
                                                  Last updated: {formatDate(womanLocation.lastUpdated)}
                                                </p>
                                                {!womanLocation.isSessionActive && (
                                                  <p className="mt-1 text-xs font-medium text-amber-700">
                                                    Location session is not active
                                                  </p>
                                                )}
                                              </>
                                            ) : (
                                              <p className="mt-2 text-sm text-gray-500">
                                                Woman's location is unavailable.
                                              </p>
                                            )}
                                          </div>

                                          <div className="rounded-lg border border-blue-100 bg-blue-50/50 p-3">
                                            <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
                                              Accepted Volunteer Location
                                            </p>

                                            {hasCoordinates(volunteerLocation) ? (
                                              <>
                                                <p className="mt-2 break-all text-sm font-medium text-gray-800">
                                                  {renderLocation(volunteerLocation)}
                                                </p>
                                                {volunteerLocation.accuracy !== null &&
                                                  volunteerLocation.accuracy !== undefined && (
                                                    <p className="mt-1 text-xs text-gray-500">
                                                      Accuracy: ±{Math.round(volunteerLocation.accuracy)} m
                                                    </p>
                                                  )}
                                                <p className="mt-2 text-xs text-gray-500">
                                                  Last updated: {formatDate(volunteerLocation.lastUpdated)}
                                                </p>
                                              </>
                                            ) : (
                                              <p className="mt-2 text-sm text-gray-500">
                                                Volunteer location is unavailable.
                                              </p>
                                            )}
                                          </div>
                                        </div>

                                        <div className="mt-3 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2">
                                          <p className="text-xs text-gray-500">
                                            Approximate straight-line distance between the latest available locations
                                          </p>
                                          <p className="mt-1 text-sm font-semibold text-gray-800">
                                            {Number.isFinite(distanceKm)
                                              ? `${distanceKm.toFixed(2)} km`
                                              : "Distance unavailable — both locations are required."}
                                          </p>
                                        </div>
                                      </div>
                                    );
                                  })()}
                                </div>
                              );
                            })()
                          )}

                        </div>
                      )}

                    </div>
                  ))}

                </div>
              )}

            </div>
          )}

        </section>
        )}

        {/* ======================================
            INCIDENT REPORTS AND PERFORMANCE ANALYTICS
        ====================================== */}
        {activePage === "reports" && (
          <section className="space-y-6">
            <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-emerald-50 p-3 text-emerald-700"><BarChart3 size={22} /></div>
                  <div>
                    <h2 className="text-lg font-bold text-gray-900">Performance Analytics</h2>
                    <p className="text-sm text-gray-500">Organization-wide emergency response and account metrics.</p>
                  </div>
                </div>
                <button type="button" onClick={loadReportsPage} disabled={incidentReportLoading || performanceLoading} className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50">
                  <RefreshCw size={15} className={incidentReportLoading || performanceLoading ? "animate-spin" : ""} /> Refresh Reports
                </button>
              </div>

              {reportError && <div className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{reportError}</div>}

              {performanceLoading && !performanceMetrics ? (
                <div className="flex items-center justify-center gap-2 py-10 text-sm text-gray-500"><RefreshCw size={17} className="animate-spin" /> Loading analytics...</div>
              ) : performanceMetrics ? (
                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {[
                    ["Registered Users", performanceMetrics.registeredUsers ?? 0],
                    ["Registered Women", performanceMetrics.registeredWomen ?? 0],
                    ["Approved Volunteers", performanceMetrics.approvedVolunteers ?? 0],
                    ["Emergency Alerts", performanceMetrics.totalEmergencyAlerts ?? 0],
                    ["Average Response Time", performanceMetrics.averageResponseTimeMinutes == null ? "N/A" : `${performanceMetrics.averageResponseTimeMinutes} min`],
                    ["Successful Assistance Rate", `${performanceMetrics.successfulAssistanceRate ?? 0}%`],
                    ["Volunteer Response Rate", `${performanceMetrics.volunteerResponseRate ?? 0}%`],
                    ["Active Users (Last 30 Days)", performanceMetrics.monthlyActiveUsersLast30Days ?? 0],
                    ["Resolved / Cancelled", `${performanceMetrics.resolvedIncidents ?? 0} / ${performanceMetrics.cancelledIncidents ?? 0}`],
                    ["Completed Assignments", performanceMetrics.completedAssignments ?? 0],
                    ["Total Valid Offers", performanceMetrics.totalAssignmentOffers ?? 0],
                    ["Accepted Assignments", performanceMetrics.acceptedAssignments ?? 0]
                  ].map(([label, value]) => (
                    <div key={label} className="rounded-xl border border-gray-100 bg-gray-50 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">{label}</p>
                      <p className="mt-2 text-2xl font-bold text-gray-900">{value}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="py-8 text-center text-sm text-gray-500">Performance analytics are not available yet.</p>
              )}

              <div className="mt-6 border-t border-gray-100 pt-5">
                <h3 className="font-semibold text-gray-900">Monthly Incident Summary</h3>
                {monthlyIncidentData.length ? (
                  <div className="mt-3 overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200 text-left text-sm">
                      <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500"><tr><th className="px-4 py-3">Month</th><th className="px-4 py-3">Total Incidents</th><th className="px-4 py-3">Resolved</th><th className="px-4 py-3">Active</th><th className="px-4 py-3">Cancelled</th></tr></thead>
                      <tbody className="divide-y divide-gray-100 bg-white">
                        {monthlyIncidentData.map((item) => {
                          const monthLabel = new Date(Number(item._id.year), Number(item._id.month) - 1, 1).toLocaleString(undefined, { month: "long", year: "numeric" });
                          return <tr key={`${item._id.year}-${item._id.month}`}><td className="whitespace-nowrap px-4 py-3 font-medium text-gray-800">{monthLabel}</td><td className="px-4 py-3 text-gray-700">{item.incidents ?? 0}</td><td className="px-4 py-3 text-gray-700">{item.resolved ?? 0}</td><td className="px-4 py-3 text-gray-700">{item.active ?? 0}</td><td className="px-4 py-3 text-gray-700">{item.cancelled ?? 0}</td></tr>;
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : <p className="mt-3 text-sm text-gray-500">No monthly incident data is available.</p>}
              </div>
              <p className="mt-4 text-xs leading-relaxed text-gray-400">Metric definitions: response time is measured from incident creation to the first recorded volunteer acceptance. Volunteer acceptance rate excludes cancelled offers and counts accepted, responding and completed assignments as accepted. Active users are users associated with an incident or accepted volunteer assignment during the last 30 days. The current successful assistance rate is calculated as resolved incidents divided by all incidents.</p>
            </div>

            <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-blue-50 p-3 text-blue-700"><FileText size={22} /></div>
                  <div><h2 className="text-lg font-bold text-gray-900">Incident Reports</h2><p className="text-sm text-gray-500">Filter emergency incidents and export the results as a CSV file.</p></div>
                </div>
                <button type="button" onClick={exportIncidentReportsCSV} disabled={!incidentReports.length} className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"><Download size={16} /> Export CSV</button>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
                <label className="text-sm font-medium text-gray-700">Start Date<input type="date" value={reportStartDate} onChange={(event) => setReportStartDate(event.target.value)} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm" /></label>
                <label className="text-sm font-medium text-gray-700">End Date<input type="date" value={reportEndDate} min={reportStartDate || undefined} onChange={(event) => setReportEndDate(event.target.value)} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm" /></label>
                <label className="text-sm font-medium text-gray-700">Incident Status<select value={reportStatus} onChange={(event) => setReportStatus(event.target.value)} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm"><option value="all">All Statuses</option><option value="active">Active</option><option value="acknowledged">Acknowledged</option><option value="responding">Responding</option><option value="resolved">Resolved</option><option value="cancelled">Cancelled</option></select></label>
                <label className="text-sm font-medium text-gray-700">Incident Type<select value={reportIncidentType} onChange={(event) => setReportIncidentType(event.target.value)} className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm"><option value="all">All Types</option><option value="sos">SOS</option><option value="manual_emergency">Manual Emergency</option></select></label>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" onClick={fetchIncidentReports} disabled={incidentReportLoading || (reportStartDate && reportEndDate && reportStartDate > reportEndDate)} className="inline-flex items-center gap-2 rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-gray-700 disabled:opacity-50"><Search size={15} /> Generate Report</button>
                <button type="button" onClick={() => { setReportStartDate(""); setReportEndDate(""); setReportStatus("all"); setReportIncidentType("all"); }} className="rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50">Clear Filters</button>
              </div>

              {incidentReportLoading ? <div className="py-8 text-center text-sm text-gray-500">Loading incident report...</div> : incidentReports.length === 0 ? <div className="py-8 text-center text-sm text-gray-500">No incident report records found. Generate a report to view results.</div> : (
                <div className="mt-5 overflow-x-auto">
                  <table className="min-w-[950px] w-full divide-y divide-gray-200 text-left text-sm">
                    <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500"><tr><th className="px-3 py-3">Incident Number</th><th className="px-3 py-3">Date</th><th className="px-3 py-3">Reported By</th><th className="px-3 py-3">Type</th><th className="px-3 py-3">Status</th><th className="px-3 py-3">Volunteer</th><th className="px-3 py-3">Response Time</th><th className="px-3 py-3">Resolution Date</th></tr></thead>
                    <tbody className="divide-y divide-gray-100">
                      {incidentReports.map((incident) => (
                        <tr key={incident._id}>
                          <td className="max-w-32 break-all px-3 py-3 font-mono text-xs text-gray-600">{incident.incidentNumber || String(incident._id).slice(-8)}</td>
                          <td className="whitespace-nowrap px-3 py-3 text-gray-700">{formatDate(incident.startedAt || incident.createdAt)}</td>
                          <td className="px-3 py-3 text-gray-700">{incident.user?.fullName || "Not available"}</td>
                          <td className="px-3 py-3 capitalize text-gray-700">{incident.incidentType === "manual_emergency" ? "Manual Emergency" : "SOS"}</td>
                          <td className="px-3 py-3"><span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold capitalize text-gray-700">{incident.status || "active"}</span></td>
                          <td className="px-3 py-3 text-gray-700">{incident.assignedVolunteerName || "Not assigned"}</td>
                          <td className="whitespace-nowrap px-3 py-3 text-gray-700">{incident.responseTimeMinutes == null ? "Not recorded" : `${incident.responseTimeMinutes} min`}</td>
                          <td className="whitespace-nowrap px-3 py-3 text-gray-700">{incident.resolutionDate ? formatDate(incident.resolutionDate) : "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <p className="mt-3 text-xs text-gray-400">{incidentReports.length} incident record(s) in the current report.</p>
            </div>
          </section>
        )}

        {/* ======================================
            MANAGED USER DETAILS MODAL
        ====================================== */}
        {selectedUser && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={() => setSelectedUser(null)}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="managed-user-details-title"
              className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-7"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4 border-b border-gray-100 pb-4">

                <div>
                  <h2
                    id="managed-user-details-title"
                    className="text-xl font-bold text-gray-900"
                  >
                    User Details
                  </h2>

                  <p className="mt-1 text-sm text-gray-500">
                    Complete account information
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedUser(null)}
                  aria-label="Close user details"
                  className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-800"
                >
                  <XCircle size={20} />
                </button>

              </div>

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">

                <div className="rounded-xl bg-gray-50 p-4 sm:col-span-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Full Name
                  </p>

                  <p className="mt-1 break-words font-semibold text-gray-900">
                    {selectedUser.fullName || "Not available"}
                  </p>
                </div>

                <div className="rounded-xl bg-gray-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Email Address
                  </p>

                  <p className="mt-1 break-all text-sm text-gray-800">
                    {selectedUser.email || "Not available"}
                  </p>
                </div>

                <div className="rounded-xl bg-gray-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Phone Number
                  </p>

                  <p className="mt-1 break-words text-sm text-gray-800">
                    {selectedUser.phoneNumber || "Not available"}
                  </p>
                </div>

                <div className="rounded-xl bg-gray-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Account Type
                  </p>

                  <p className="mt-1 text-sm font-semibold capitalize text-gray-800">
                    {selectedUser.role || "Not available"}
                  </p>
                </div>

                <div className="rounded-xl bg-gray-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Account Status
                  </p>

                  <span
                    className={`mt-2 inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                      selectedUser.isActive
                        ? "bg-green-100 text-green-700"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {selectedUser.isActive ? "Active" : "Inactive"}
                  </span>
                </div>

                <div className="rounded-xl bg-gray-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Registration Date
                  </p>

                  <p className="mt-1 text-sm text-gray-800">
                    {formatDate(selectedUser.createdAt)}
                  </p>
                </div>

                <div className="rounded-xl bg-gray-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Last Updated
                  </p>

                  <p className="mt-1 text-sm text-gray-800">
                    {formatDate(selectedUser.updatedAt)}
                  </p>
                </div>

                <div className="rounded-xl bg-gray-50 p-4 sm:col-span-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    User ID
                  </p>

                  <p className="mt-1 break-all font-mono text-xs text-gray-700">
                    {selectedUser._id || "Not available"}
                  </p>
                </div>

                {selectedUser.role === "woman" && (
                  <div className="rounded-xl border border-rose-100 bg-rose-50 p-4 sm:col-span-2">

                    <p className="text-xs font-semibold uppercase tracking-wide text-rose-700">
                      Emergency Notes
                    </p>

                    <p className="mt-2 whitespace-pre-wrap break-words text-sm text-gray-800">
                      {selectedUser.emergencyNotes ||
                        "No emergency notes provided."}
                    </p>

                  </div>
                )}

              </div>

              <div className="mt-6 flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedUser(null)}
                  className="rounded-lg bg-gray-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-gray-700"
                >
                  Close
                </button>
              </div>

            </section>
          </div>
        )}

        {/* ======================================
            ADMIN DASHBOARD FOOTER
        ====================================== */}
        <footer className="py-4 text-center text-xs text-gray-400">
          GOVINDRAKSHA — Every Draupadi deserves a Govind.
        </footer>

      </main>

    </div>
  );
}

export default AdminDashboard;
