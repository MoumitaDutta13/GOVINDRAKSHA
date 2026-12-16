import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  Clock3,
  History,
  LoaderCircle,
  MapPin,
  RefreshCw,
  ShieldAlert,
  Siren
} from "lucide-react";

import BrandHeader from "../components/BrandHeader";

const STATUS_STYLES = {
  active: "bg-red-100 text-red-800 border-red-200",
  acknowledged: "bg-amber-100 text-amber-800 border-amber-200",
  responding: "bg-blue-100 text-blue-800 border-blue-200",
  resolved: "bg-green-100 text-green-800 border-green-200",
  cancelled: "bg-gray-100 text-gray-700 border-gray-200"
};

const formatDate = (value) => {
  if (!value) return "Date not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date not available";
  }

  return date.toLocaleString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
};

const formatStatus = (status) => {
  if (!status) return "Unknown";
  return status.charAt(0).toUpperCase() + status.slice(1);
};

const formatIncidentType = (type) => {
  if (type === "sos") return "SOS Emergency";
  if (type === "manual_emergency") return "Manual Emergency";
  return type
    ? type.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase())
    : "Emergency";
};

function EmergencyHistory() {
  const navigate = useNavigate();

  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchHistory = useCallback(async () => {
    const token = localStorage.getItem("token");

    if (!token) {
      navigate("/login");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/emergency/history", {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        }
      });

      const result = await response.json().catch(() => ({}));

      if (response.status === 401 || response.status === 403) {
        throw new Error(
          result.message || "Your session may have expired. Please log in again."
        );
      }

      if (!response.ok || result.success !== true) {
        throw new Error(
          result.message || `Unable to load emergency history (HTTP ${response.status}).`
        );
      }

      setIncidents(Array.isArray(result.incidents) ? result.incidents : []);
    } catch (fetchError) {
      console.error("Emergency history fetch error:", fetchError);
      setError(
        fetchError.message ||
        "Something went wrong while loading your emergency history."
      );
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#fffaf7] text-gray-800">
      <nav className="sticky top-0 z-40 bg-white border-b border-[#f0e2df] shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-10 py-3 flex items-center justify-between gap-4">
          <BrandHeader />
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 rounded-full bg-[#91385d] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#702746]"
          >
            <ArrowLeft size={17} />
            <span>Dashboard</span>
          </Link>
        </div>
      </nav>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 md:px-10 py-7 sm:py-10">
        <section className="mb-7">
          <p className="text-xs sm:text-sm text-[#a46a77] font-semibold tracking-wide">
            GOVINDRAKSHA • YOUR SAFETY RECORDS
          </p>

          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mt-2">
            <div>
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#5b0920]">
                Emergency History
              </h1>
              <p className="text-sm sm:text-base text-gray-500 mt-2">
                Review your previous emergency alerts and their latest recorded statuses.
              </p>
            </div>

            <button
              type="button"
              onClick={fetchHistory}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#e8cbd5] bg-white px-4 py-2.5 text-sm font-semibold text-[#91385d] hover:bg-pink-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <LoaderCircle size={17} className="animate-spin" />
              ) : (
                <RefreshCw size={17} />
              )}
              Refresh
            </button>
          </div>
        </section>

        {!loading && !error && (
          <div className="mb-5 rounded-2xl border border-[#f0e2df] bg-white p-4 sm:p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#fbeaf0]">
                <History size={23} className="text-[#91385d]" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total recorded incidents</p>
                <p className="text-2xl font-bold text-[#5b0920]">{incidents.length}</p>
              </div>
            </div>
          </div>
        )}

        {loading && (
          <div className="rounded-2xl border border-[#f0e2df] bg-white px-5 py-12 text-center">
            <LoaderCircle size={34} className="mx-auto animate-spin text-[#91385d]" />
            <p className="mt-4 text-sm font-medium text-gray-600">
              Loading your emergency history...
            </p>
          </div>
        )}

        {!loading && error && (
          <div
            role="alert"
            className="rounded-2xl border border-red-200 bg-red-50 p-5 sm:p-6"
          >
            <div className="flex items-start gap-3">
              <ShieldAlert size={23} className="mt-0.5 shrink-0 text-red-600" />
              <div className="flex-1">
                <h2 className="font-bold text-red-800">
                  We couldn't load your emergency history
                </h2>
                <p className="mt-2 text-sm leading-6 text-red-700">{error}</p>
                <button
                  type="button"
                  onClick={fetchHistory}
                  className="mt-4 rounded-lg bg-red-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-800"
                >
                  Try again
                </button>
              </div>
            </div>
          </div>
        )}

        {!loading && !error && incidents.length === 0 && (
          <div className="rounded-2xl border border-[#f0e2df] bg-white px-5 py-12 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#fbeaf0]">
              <Siren size={28} className="text-[#91385d]" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-[#5b0920]">
              No emergency records yet
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-500">
              When you create an emergency alert, its record will appear here.
            </p>
          </div>
        )}

        {!loading && !error && incidents.length > 0 && (
          <section aria-label="Emergency incident records" className="space-y-4">
            {incidents.map((incident, index) => {
              const location = incident.initialLocation || {};
              const hasCoordinates =
                Number.isFinite(Number(location.latitude)) &&
                Number.isFinite(Number(location.longitude)) &&
                location.latitude !== null &&
                location.longitude !== null;

              const mapsUrl = hasCoordinates
                ? `https://www.google.com/maps?q=${encodeURIComponent(
                    `${location.latitude},${location.longitude}`
                  )}`
                : null;

              const statusClass =
                STATUS_STYLES[incident.status] ||
                "bg-gray-100 text-gray-700 border-gray-200";

              return (
                <article
                  key={incident._id || incident.incidentNumber || index}
                  className="rounded-2xl border border-[#f0e2df] bg-white p-4 sm:p-6 shadow-sm"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#fbeaf0]">
                        <Siren size={22} className="text-[#91385d]" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold tracking-wide text-gray-500">
                          INCIDENT {incidents.length - index}
                        </p>
                        <h2 className="mt-1 break-all text-base sm:text-lg font-bold text-[#5b0920]">
                          {incident.incidentNumber || "Incident number unavailable"}
                        </h2>
                        <p className="mt-1 text-sm text-gray-600">
                          {formatIncidentType(incident.incidentType)}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`inline-flex w-fit items-center rounded-full border px-3 py-1.5 text-xs font-bold ${statusClass}`}
                    >
                      {formatStatus(incident.status)}
                    </span>
                  </div>

                  <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-gray-100 pt-4">
                    <div className="flex items-start gap-2.5">
                      <CalendarDays size={18} className="mt-0.5 shrink-0 text-[#91385d]" />
                      <div>
                        <p className="text-xs text-gray-500">Date and time</p>
                        <p className="mt-1 text-sm font-medium text-gray-800">
                          {formatDate(incident.startedAt || incident.createdAt)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <Clock3 size={18} className="mt-0.5 shrink-0 text-[#91385d]" />
                      <div>
                        <p className="text-xs text-gray-500">Last recorded update</p>
                        <p className="mt-1 text-sm font-medium text-gray-800">
                          {formatDate(
                            incident.cancelledAt ||
                            incident.resolvedAt ||
                            incident.acknowledgedAt ||
                            incident.updatedAt
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5 sm:col-span-2">
                      <MapPin size={18} className="mt-0.5 shrink-0 text-[#91385d]" />
                      <div className="min-w-0">
                        <p className="text-xs text-gray-500">Initial emergency location</p>
                        {hasCoordinates ? (
                          <>
                            <p className="mt-1 break-all text-sm font-medium text-gray-800">
                              {location.latitude}, {location.longitude}
                            </p>
                            <a
                              href={mapsUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="mt-1 inline-block text-xs font-semibold text-[#91385d] underline underline-offset-2"
                            >
                              View location on map
                            </a>
                          </>
                        ) : (
                          <p className="mt-1 text-sm text-gray-500">
                            Location information is not available.
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {incident.resolutionNote && (
                    <div className="mt-4 rounded-xl bg-[#fff8f4] p-3">
                      <p className="text-xs font-semibold text-[#7b263d]">
                        Resolution note
                      </p>
                      <p className="mt-1 text-sm leading-6 text-gray-700">
                        {incident.resolutionNote}
                      </p>
                    </div>
                  )}
                </article>
              );
            })}
          </section>
        )}

        <p className="mt-8 text-center text-xs text-gray-400">
          GOVINDRAKSHA — Every Draupadi deserves a Govind.
        </p>
      </main>
    </div>
  );
}

export default EmergencyHistory;