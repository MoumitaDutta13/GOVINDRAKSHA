
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, Link } from "react-router-dom";

import {
  Siren,
  MapPin,
  Users,
  LogOut,
  Phone,
  BellRing,
  History,
  ShieldCheck,
  ChevronRight,
  Menu,
  X,
  LayoutDashboard,
  UserRound,
  Headset,
  Copy,
  CheckCircle,
  LoaderCircle,
  ShieldAlert,
  ArrowRight,
  ArrowLeft,
  RefreshCw,
  Mail,
  ArrowUpRight
} from "lucide-react";

import BrandHeader from "../components/BrandHeader";

function Dashboard() {
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);

  // SOS STATES
  const [showSosConfirmation, setShowSosConfirmation] = useState(false);
  const [sosLoading, setSosLoading] = useState(false);
  const [sosError, setSosError] = useState("");
  const [activeIncident, setActiveIncident] = useState(null);
  const [isRestoringIncident, setIsRestoringIncident] = useState(true);
  const [incidentStatusCheckFailed, setIncidentStatusCheckFailed] = useState(false);
  const [wasIncidentRestored, setWasIncidentRestored] = useState(false);

  const [notificationResults, setNotificationResults] = useState({
    emergencyContacts: [],
    volunteers: []
  });

  // LOCATION AND CONTACT STATES
  const [shareLinks, setShareLinks] = useState([]);
  const [shareLinkError, setShareLinkError] = useState("");
  const [copiedIndex, setCopiedIndex] = useState(null);

  // REFS
  const watchIdRef = useRef(null);
  const sessionIdRef = useRef(null);
  const incidentIdRef = useRef(null);
  const mountedRef = useRef(true);
  const touchStartXRef = useRef(null);
  const sosRequestLockRef = useRef(false);

  // USER DETAILS
  const user = (() => {
    try {
      return JSON.parse(localStorage.getItem("user")) || {};
    } catch {
      return {};
    }
  })();

  // LOGOUT
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/");
  };

  const closeMenu = () => setMenuOpen(false);

  // AUTHENTICATED API REQUEST
  const sosAPI = useCallback(async (endpoint, method, data) => {
    const token = localStorage.getItem("token");

    if (!token) {
      throw new Error(
        "Your login session has expired. Please log in again."
      );
    }

    const response = await fetch(endpoint, {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: data ? JSON.stringify(data) : undefined
    });

    const responseText = await response.text();

    let result = {};

    if (responseText.trim()) {
      try {
        result = JSON.parse(responseText);
      } catch {
        throw new Error(
          `Server returned an invalid response (HTTP ${response.status}). Please check the backend terminal.`
        );
      }
    }

    if (!response.ok) {
      throw new Error(
        result.message ||
        `Request failed with HTTP ${response.status}.`
      );
    }

    if (!responseText.trim()) {
      throw new Error(
        `The server returned an empty response (HTTP ${response.status}).`
      );
    }

    return result;
  }, []);

  // CLEAR LOCATION TRACKING
  const clearLocationTracking = useCallback(() => {
    if (watchIdRef.current !== null) {
      navigator.geolocation?.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
  }, []);

  // UPDATE LIVE LOCATION
  const updateLiveLocation = useCallback(async (position, sessionId) => {
    const location = {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
      accuracy: position.coords.accuracy
    };

    await sosAPI(
      `/api/location/update/${sessionId}`,
      "PUT",
      location
    );
  }, [sosAPI]);

  // RESUME LOCATION TRACKING FOR AN EXISTING INCIDENT
  const resumeLocationTracking = useCallback((sessionId) => {
    if (!navigator.geolocation || !window.isSecureContext) {
      setSosError(
        "Your emergency is still active, but this browser cannot resume live location tracking. Keep your trusted contacts informed."
      );
      return;
    }

    clearLocationTracking();

    const watchId = navigator.geolocation.watchPosition(
      async (position) => {
        if (!mountedRef.current) return;

        try {
          await updateLiveLocation(position, sessionId);
        } catch (error) {
          console.error("Restored live location update error:", error);

          if (mountedRef.current) {
            setSosError(
              "Your emergency is active, but a live location update could not be sent. Please check your internet connection."
            );
          }
        }
      },
      (error) => {
        console.error("Restored location tracking error:", error);

        if (mountedRef.current) {
          setSosError(
            "Your emergency is active, but location permission or tracking is unavailable. Please check your browser location settings."
          );
        }
      },
      {
        enableHighAccuracy: true,
        maximumAge: 5000,
        timeout: 30000
      }
    );

    watchIdRef.current = watchId;
  }, [clearLocationTracking, updateLiveLocation]);

  // REFRESH THE DASHBOARD USING THE SAME RECOVERY FLOW AS A NORMAL PAGE LOAD.
  // Reloading does not create, cancel, or modify an emergency incident.
  const handleDashboardRefresh = () => {
    window.location.reload();
  };

  // RESTORE AN ACTIVE INCIDENT AFTER A PAGE REFRESH.
  useEffect(() => {
    let cancelled = false;

    const restoreActiveIncident = async () => {
      if (!localStorage.getItem("token")) {
        navigate("/login");
        return;
      }

      try {
        const result = await sosAPI("/api/emergency/active", "GET");

        if (cancelled || !mountedRef.current) return;

        setIncidentStatusCheckFailed(false);

        if (!result.incident) return;

        const incident = result.incident;
        const incidentId = incident._id || incident.id;
        const session = result.locationSession;

        setActiveIncident({
          ...incident,
          id: incidentId,
          assignments: result.assignments || []
        });

        incidentIdRef.current = incidentId;
        setWasIncidentRestored(true);

        if (session?._id && session.isActive) {
          sessionIdRef.current = session._id;
          resumeLocationTracking(session._id);
        } else {
          setSosError(
            "An existing emergency is still active, but its location session is no longer active. Do not create another SOS. Please contact your trusted contacts or local emergency services while the incident is reviewed."
          );
        }
      } catch (error) {
        if (!cancelled && mountedRef.current) {
          console.error("Active incident recovery error:", error);

          setIncidentStatusCheckFailed(true);

          setSosError(
            "We could not verify your emergency status. Please refresh the page before trying SOS again."
          );
        }
      } finally {
        if (!cancelled && mountedRef.current) {
          setIsRestoringIncident(false);
        }
      }
    };

    restoreActiveIncident();

    return () => {
      cancelled = true;
    };
  }, [navigate, resumeLocationTracking, sosAPI]);

  // AN INCIDENT IS OPEN UNTIL THE BACKEND MARKS IT RESOLVED OR CANCELLED.
  const isIncidentOpen = Boolean(
    activeIncident &&
    !["resolved", "cancelled"].includes(activeIncident.status)
  );

  // OPEN SOS CONFIRMATION
  const openSosConfirmation = () => {
    if (
      sosLoading ||
      isRestoringIncident ||
      incidentStatusCheckFailed ||
      isIncidentOpen ||
      sosRequestLockRef.current
    ) {
      return;
    }

    setSosError("");
    setShowSosConfirmation(true);
  };

  // CANCEL BEFORE CREATING INCIDENT
  const cancelSosConfirmation = () => {
    setShowSosConfirmation(false);
    touchStartXRef.current = null;
  };

  // SWIPE GESTURE
  const handleTouchStart = (event) => {
    touchStartXRef.current = event.changedTouches[0].clientX;
  };

  const handleTouchEnd = (event) => {
    if (touchStartXRef.current === null) return;

    const endX = event.changedTouches[0].clientX;
    const difference = endX - touchStartXRef.current;

    touchStartXRef.current = null;

    if (difference > 80) {
      setShowSosConfirmation(false);
      activateSOS();
    } else if (difference < -80) {
      cancelSosConfirmation();
    }
  };

  // ACTIVATE SOS AFTER CONFIRMATION
  const activateSOS = () => {
    if (
      sosLoading ||
      isRestoringIncident ||
      incidentStatusCheckFailed ||
      isIncidentOpen ||
      sosRequestLockRef.current
    ) {
      return;
    }

    if (!localStorage.getItem("token")) {
      setSosError(
        "Please log in again before activating SOS."
      );
      return;
    }

    if (!navigator.geolocation) {
      setSosError(
        "Your browser does not support location access."
      );
      return;
    }

    if (!window.isSecureContext) {
      setSosError(
        "Location access requires a secure HTTPS connection."
      );
      return;
    }

    // Immediate lock prevents rapid repeated clicks.
    sosRequestLockRef.current = true;

    setSosLoading(true);
    setSosError("");
    setShareLinkError("");
    setShareLinks([]);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        let sessionId = null;

        try {
          if (!mountedRef.current) return;

          const location = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy
          };

          // STEP 1: START LOCATION SESSION
          const sessionResult = await sosAPI(
            "/api/location/start",
            "POST",
            location
          );

          sessionId = sessionResult.session?._id;

          if (!sessionId) {
            throw new Error(
              "The backend did not return a location session ID."
            );
          }

          sessionIdRef.current = sessionId;

          if (!mountedRef.current) {
            await sosAPI(
              `/api/location/stop/${sessionId}`,
              "PUT"
            ).catch(() => {});

            return;
          }

          // STEP 2: START LIVE LOCATION TRACKING
          const watchId = navigator.geolocation.watchPosition(
            async (updatedPosition) => {
              if (!mountedRef.current) return;

              try {
                await updateLiveLocation(
                  updatedPosition,
                  sessionId
                );
              } catch (error) {
                console.error(
                  "Live location update error:",
                  error
                );
              }
            },
            (error) => {
              console.error(
                "Location tracking error:",
                error
              );

              if (mountedRef.current) {
                setSosError(
                  "Your emergency is active, but live location tracking was interrupted."
                );
              }
            },
            {
              enableHighAccuracy: true,
              maximumAge: 5000,
              timeout: 30000
            }
          );

          watchIdRef.current = watchId;

          // STEP 3: CREATE EMERGENCY INCIDENT
          const emergencyResult = await sosAPI(
            `/api/emergency/create/${sessionId}`,
            "POST"
          );

          const incident = emergencyResult.incident;

          if (!incident?.id) {
            throw new Error(
              "The backend did not return an incident ID."
            );
          }

          incidentIdRef.current = incident.id;

          if (mountedRef.current) {
            setActiveIncident(incident);

            setShareLinks(
              emergencyResult.shareLinks || []
            );

            setShareLinkError(
              emergencyResult.shareLinkError || ""
            );

            setNotificationResults(
              emergencyResult.notifications || {
                emergencyContacts: [],
                volunteers: []
              }
            );
          }

        } catch (error) {
          console.error("SOS activation error:", error);

          // A network interruption can happen after the server has already
          // created the incident. Check the server before stopping the session.
          let recoveredIncident = null;
          let recoveredSession = null;

          try {
            const recoveryResult = await sosAPI(
              "/api/emergency/active",
              "GET"
            );

            if (recoveryResult.incident) {
              recoveredIncident = recoveryResult.incident;
              recoveredSession = recoveryResult.locationSession;
            }
          } catch (recoveryError) {
            console.error(
              "Unable to verify incident after activation error:",
              recoveryError
            );
          }

          if (recoveredIncident) {
            const recoveredId =
              recoveredIncident._id || recoveredIncident.id;

            const recoveredSessionId =
              recoveredSession?._id ||
              recoveredIncident.locationSession?._id ||
              recoveredIncident.locationSession;

            incidentIdRef.current = recoveredId;

            if (recoveredSessionId && recoveredSession?.isActive) {
              sessionIdRef.current = recoveredSessionId;
              resumeLocationTracking(recoveredSessionId);
            } else {
              sessionIdRef.current = null;
            }

            if (mountedRef.current) {
              setActiveIncident({
                ...recoveredIncident,
                id: recoveredId
              });

              setWasIncidentRestored(true);

              setSosError(
                recoveredSession?.isActive
                  ? "An emergency incident is already active. Its status has been restored below."
                  : "An emergency incident is already active, but its location session is not active. Do not create another SOS. Please contact your trusted contacts or local emergency services."
              );
            }
          } else {
            clearLocationTracking();

            // Stop only when the server confirms that no incident uses this session.
            if (sessionId) {
              await sosAPI(
                `/api/location/stop/${sessionId}`,
                "PUT"
              ).catch((stopError) => {
                console.error(
                  "Unable to stop failed session:",
                  stopError
                );
              });
            }

            sessionIdRef.current = null;

            if (mountedRef.current) {
              setSosError(error.message);
            }
          }

        } finally {
          sosRequestLockRef.current = false;

          if (mountedRef.current) {
            setSosLoading(false);
          }
        }
      },
      (error) => {
        let message =
          "Unable to access your current location.";

        if (error.code === 1) {
          message =
            "Location permission was denied. Please allow location access in your browser.";
        } else if (error.code === 2) {
          message =
            "Your device could not determine your location.";
        } else if (error.code === 3) {
          message =
            "The location request timed out. Please try again.";
        }

        sosRequestLockRef.current = false;

        if (mountedRef.current) {
          setSosError(message);
          setSosLoading(false);
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 30000,
        maximumAge: 5000
      }
    );
  };

  // KEEP THE WOMAN'S INCIDENT STATUS SYNCHRONIZED WITH THE SERVER.
  useEffect(() => {
    const incidentId =
      activeIncident?.id || activeIncident?._id;

    if (!incidentId) return;

    let cancelled = false;

    const refreshIncidentStatus = async () => {
      try {
        const result = await sosAPI(
          `/api/emergency/${incidentId}`,
          "GET"
        );

        if (
          cancelled ||
          !mountedRef.current ||
          !result.incident
        ) {
          return;
        }

        const latestIncident = result.incident;

        setActiveIncident(previous => ({
          ...(previous || {}),
          ...latestIncident,
          id: latestIncident._id ||
            latestIncident.id ||
            incidentId,
          assignments:
            result.assignments ||
            latestIncident.assignments ||
            []
        }));

        if (
          ["resolved", "cancelled"].includes(
            latestIncident.status
          )
        ) {
          clearLocationTracking();
          sessionIdRef.current = null;
          incidentIdRef.current = null;
        }
      } catch (error) {
        console.error(
          "Incident status refresh error:",
          error
        );
      }
    };

    refreshIncidentStatus();

    const intervalId = setInterval(
      refreshIncidentStatus,
      5000
    );

    return () => {
      cancelled = true;
      clearInterval(intervalId);
    };
  }, [
    activeIncident?.id,
    activeIncident?._id,
    clearLocationTracking,
    sosAPI
  ]);

  // CANCEL ACTIVE EMERGENCY
  const cancelSOS = async () => {
    if (!incidentIdRef.current || sosLoading) return;

    const confirmed = window.confirm(
      "Are you sure you want to cancel this emergency incident?"
    );

    if (!confirmed) return;

    setSosLoading(true);
    setSosError("");

    try {
      await sosAPI(
        `/api/emergency/cancel/${incidentIdRef.current}`,
        "PUT"
      );

      clearLocationTracking();

      sessionIdRef.current = null;
      incidentIdRef.current = null;

      setActiveIncident(null);
      setShareLinks([]);
      setShareLinkError("");

      setNotificationResults({
        emergencyContacts: [],
        volunteers: []
      });

      setWasIncidentRestored(false);
      setCopiedIndex(null);

    } catch (error) {
      setSosError(error.message);
    } finally {
      setSosLoading(false);
    }
  };

  // COPY EMERGENCY MESSAGE
  const copyEmergencyMessage = async (message, index) => {
    try {
      await navigator.clipboard.writeText(message);

      setCopiedIndex(index);

      setTimeout(() => {
        if (mountedRef.current) {
          setCopiedIndex(current =>
            current === index ? null : current
          );
        }
      }, 2000);

    } catch {
      setSosError(
        "Unable to copy the message automatically. Please copy it manually."
      );
    }
  };

  // CLEAN UP BROWSER TRACKING ON UNMOUNT
  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      clearLocationTracking();
    };
  }, [clearLocationTracking]);

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#fffaf7] text-gray-800">

      {/* NAVBAR */}
      <nav className="sticky top-0 z-40 bg-[#5b0920] text-white shadow-lg">

        <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-10 py-4">

          <div className="flex items-center justify-between gap-3">

            <BrandHeader dark compact />

            {/* DESKTOP NAVIGATION */}
            <div className="hidden lg:flex items-center gap-6 text-sm font-medium text-white">


              <Link to="/profile" className="hover:text-[#f2dba8] transition">
                My Profile
              </Link>

              <Link to="/contacts" className="hover:text-[#f2dba8] transition">
                My Contacts
              </Link>

              <a href="#support" className="hover:text-[#f2dba8] transition">
                Help & Support
              </a>

            </div>

            {/* DESKTOP LOGOUT */}
            <button
              onClick={handleLogout}
              className="hidden lg:flex items-center gap-2 bg-white/10 text-white px-5 py-2.5 rounded-full hover:bg-white/20 transition"
            >
              <LogOut size={17} />
              Logout
            </button>

            {/* MOBILE MENU BUTTON */}
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label="Toggle navigation menu"
              aria-expanded={menuOpen}
              className="lg:hidden p-2 text-white rounded-lg hover:bg-white/10"
            >
              {menuOpen ? <X size={27} /> : <Menu size={27} />}
            </button>

          </div>

          {/* MOBILE MENU */}
          {menuOpen && (

            <div className="lg:hidden mt-4 pt-4 pb-3 border-t border-white/20 flex flex-col gap-1">

              <MobileLink
                to="/dashboard"
                icon={<LayoutDashboard size={19} />}
                onClick={closeMenu}
              >
                Dashboard
              </MobileLink>

              <MobileLink
                to="/profile"
                icon={<UserRound size={19} />}
                onClick={closeMenu}
              >
                My Profile
              </MobileLink>

              <MobileLink
                to="/contacts"
                icon={<Phone size={19} />}
                onClick={closeMenu}
              >
                My Contacts
              </MobileLink>

              <MobileAnchor
                href="#support"
                icon={<Headset size={19} />}
                onClick={closeMenu}
              >
                Help & Support
              </MobileAnchor>

              <button
                onClick={handleLogout}
                className="flex items-center gap-3 text-left px-4 py-3 mt-2 rounded-xl text-white font-semibold hover:bg-white/10"
              >
                <LogOut size={19} />
                Logout
              </button>

            </div>

          )}

        </div>

      </nav>

      {/* MAIN CONTENT */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 md:px-10 py-6 sm:py-8">

        {/* WELCOME */}
        <section className="mb-6 sm:mb-8">

          <p className="text-xs sm:text-sm text-[#a46a77] font-semibold tracking-wide">
            YOUR PERSONAL SAFETY SPACE
          </p>

          <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#5b0920] mt-2 break-words">
            Welcome{user.fullName ? `, ${user.fullName}` : " Back"}!
          </h2>

          <p className="text-gray-500 text-sm sm:text-base mt-2">
            Your safety matters. Your support is always important.
          </p>

        </section>

        {/* DASHBOARD REFRESH - OUTSIDE THE SOS PANEL */}
        <div className="flex justify-end mb-3">
          <button
            type="button"
            onClick={handleDashboardRefresh}
            disabled={isRestoringIncident}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#d8b2b8] bg-white px-4 py-2.5 text-sm font-semibold text-[#5b0920] shadow-sm transition hover:bg-[#fff3f5] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {/* SOS SECTION */}
        <section className="bg-[#5b0920] rounded-3xl px-4 py-7 sm:p-10 text-center shadow-lg">

          <p className="text-[#f2dba8] font-semibold tracking-widest text-xs sm:text-sm">
            IN CASE OF EMERGENCY
          </p>

          <h3 className="text-white text-xl sm:text-2xl md:text-3xl font-bold mt-3">
            Need help? We're here.
          </h3>

          <p className="text-pink-100 text-xs sm:text-sm mt-2 max-w-md mx-auto">
            Reach your trusted support network when you need help.
          </p>

          {/* SOS BUTTON */}
          <div className="flex justify-center my-7 sm:my-9">

            <button
              type="button"
              onClick={openSosConfirmation}
              disabled={
                sosLoading ||
                isRestoringIncident ||
                incidentStatusCheckFailed ||
                isIncidentOpen
              }
              aria-label="Open emergency SOS confirmation"
              className="w-48 h-48 sm:w-56 sm:h-56 md:w-60 md:h-60 shrink-0 rounded-full bg-[#a52e50] border-[8px] sm:border-[10px] border-[#e9bd62] shadow-[0_0_0_8px_rgba(233,189,98,0.15)] flex flex-col items-center justify-center text-white hover:scale-105 active:scale-95 transition duration-200 disabled:opacity-70 disabled:cursor-not-allowed"
            >

              {sosLoading ? (
                <LoaderCircle size={48} className="animate-spin" />
              ) : (
                <Siren
                  size={48}
                  className="sm:w-14 sm:h-14"
                  strokeWidth={1.8}
                />
              )}

              <span className="text-5xl sm:text-6xl font-extrabold mt-2 tracking-wider">
                SOS
              </span>

              <span className="text-[10px] sm:text-xs font-semibold mt-2 tracking-widest">
                {isRestoringIncident
                  ? "CHECKING STATUS"
                  : incidentStatusCheckFailed
                    ? "CHECK STATUS"
                    : sosLoading
                      ? "ACTIVATING..."
                      : isIncidentOpen
                        ? "SOS ACTIVE"
                        : "TAP FOR HELP"}
              </span>

            </button>

          </div>

          <p className="text-pink-100 text-[11px] sm:text-sm">
            {isRestoringIncident
              ? "Checking whether you have an existing emergency..."
              : incidentStatusCheckFailed
                ? "Emergency status could not be verified. Refresh the page before trying SOS again."
                : !activeIncident
                  ? "Tap SOS and confirm before activating your emergency alert."
                  : activeIncident.status === "active"
                    ? "Your emergency alert is active. Nearby support is being contacted."
                    : activeIncident.status === "acknowledged"
                      ? "Your emergency has been acknowledged by the response team."
                      : activeIncident.status === "responding"
                        ? "Your emergency is marked as responding. Please stay safe."
                        : activeIncident.status === "resolved"
                          ? "This emergency has been marked as resolved. You can activate a new SOS if needed."
                          : activeIncident.status === "cancelled"
                            ? "This emergency was cancelled. You can activate a new SOS if needed."
                            : "Your emergency status is being updated."}
          </p>

        </section>

        {/* SOS ERROR */}
        {sosError && (
          <div
            role="alert"
            className="mt-5 bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 text-sm"
          >
            {sosError}
          </div>
        )}

        {/* SOS CONFIRMATION MODAL */}
        {showSosConfirmation && (

          <div className="fixed inset-0 z-[60] bg-black/65 flex items-center justify-center p-4">

            <div className="bg-white rounded-3xl max-w-md w-full p-5 sm:p-7 shadow-2xl">

              {/* MODAL HEADER */}
              <div className="text-center">

                <div className="w-16 h-16 rounded-full bg-[#fcebf0] flex items-center justify-center mx-auto">
                  <ShieldAlert
                    size={34}
                    className="text-[#91385d]"
                  />
                </div>

                <h3 className="text-2xl font-bold text-[#5b0920] mt-4">
                  Are you sure?
                </h3>

                <p className="text-sm text-gray-600 mt-2 leading-6">
                  You are about to activate an emergency alert through GOVINDRAKSHA.
                </p>

              </div>

              {/* WARNING */}
              <div className="bg-[#fff4ed] border border-[#f4d8c8] rounded-xl p-4 mt-5">

                <p className="text-sm font-semibold text-[#7b263d]">
                  Before you confirm
                </p>

                <p className="text-xs text-gray-600 mt-2 leading-5">
                  Your current location will be shared through temporary links with your saved emergency contacts. Please confirm only if you need assistance.
                </p>

              </div>

              {/* SWIPE AREA */}
              <div
                className="mt-5 bg-[#f8f1f3] border border-pink-100 rounded-2xl p-4 text-center select-none"
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
              >

                <p className="text-sm font-semibold text-[#5b0920]">
                  Swipe to choose
                </p>

                <div className="flex items-center justify-between mt-4 gap-3">

                  <div className="flex items-center gap-1 text-gray-500 text-xs font-semibold">
                    <ArrowLeft size={17} />
                    CANCEL
                  </div>

                  <div className="flex items-center gap-1 text-[#91385d] text-xs font-semibold">
                    CONFIRM
                    <ArrowRight size={17} />
                  </div>

                </div>

                <p className="text-[11px] text-gray-500 mt-3">
                  Swipe left to cancel or right to confirm.
                </p>

              </div>

              {/* ACTION BUTTONS */}
              <div className="grid grid-cols-2 gap-3 mt-5">

                <button
                  type="button"
                  onClick={cancelSosConfirmation}
                  className="flex items-center justify-center gap-2 bg-gray-100 text-gray-700 py-3 rounded-xl font-semibold text-sm hover:bg-gray-200 transition"
                >
                  <X size={17} />
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowSosConfirmation(false);
                    activateSOS();
                  }}
                  className="flex items-center justify-center gap-2 bg-[#91385d] text-white py-3 rounded-xl font-semibold text-sm hover:bg-[#702746] transition"
                >
                  <ShieldCheck size={17} />
                  Confirm SOS
                </button>

              </div>

              <p className="text-[11px] text-center text-gray-400 mt-4">
                No emergency incident is created until you confirm.
              </p>

            </div>

          </div>

        )}

        {/* ACTIVE SOS DETAILS */}
        {activeIncident && (

          <section className="mt-6 bg-white border-2 border-red-200 rounded-2xl p-5 sm:p-7 shadow-sm">

            <div className="flex items-start gap-3">

              <div className="w-12 h-12 shrink-0 rounded-xl bg-red-100 flex items-center justify-center">
                <Siren size={25} className="text-red-600" />
              </div>

              <div className="flex-1">

                <h3 className="text-lg font-bold text-red-800">
                  Emergency Incident Created
                </h3>

                <p className="text-sm text-gray-600 mt-1">
                  Your emergency incident has been registered successfully.
                </p>

                <p className="text-xs text-gray-500 mt-2">
                  Incident Number: {activeIncident.incidentNumber}
                </p>

                <p className={`text-sm font-semibold mt-2 ${
                  activeIncident.status === "resolved"
                    ? "text-green-700"
                    : activeIncident.status === "cancelled"
                      ? "text-gray-600"
                      : "text-[#91385d]"
                }`}>
                  Status: {activeIncident.status}
                </p>

                {(activeIncident.assignments || [])
                  .filter(item =>
                    ["accepted", "responding", "completed"].includes(item.status)
                  )
                  .map(item => {
                    const responder = item.responder || {};
                    const responderUser = responder.user || responder;

                    return (
                      <div
                        key={item._id}
                        className="mt-3 rounded-lg bg-green-50 border border-green-100 p-3"
                      >
                        <p className="text-sm font-semibold text-green-800">
                          {item.status === "completed"
                            ? "Volunteer assignment completed"
                            : "A volunteer has accepted your emergency"}
                        </p>

                        <p className="text-sm text-green-800 mt-1">
                          {responderUser.fullName ||
                            responder.fullName ||
                            "Assigned volunteer"}
                        </p>

                        {item.acceptedAt && (
                          <p className="text-xs text-green-700 mt-1">
                            Accepted at: {new Date(item.acceptedAt).toLocaleString()}
                          </p>
                        )}
                      </div>
                    );
                  })}

              </div>

            </div>

            {/* CONTACT MESSAGES */}
            <div className="mt-6 border-t border-gray-200 pt-5">

              <h4 className="font-bold text-[#5b0920]">
                Trusted Contact Messages
              </h4>

              <p className="text-xs text-gray-500 mt-2 leading-5">
                GOVINDRAKSHA attempts automatic SMS and WhatsApp delivery when the corresponding Twilio settings are configured. Check the delivery results below. You can also copy a message as a fallback.
              </p>

              {shareLinkError && (
                <p className="text-sm text-red-600 mt-3">
                  {shareLinkError}
                </p>
              )}

              {wasIncidentRestored && shareLinks.length === 0 && (
                <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-3 mt-3">
                  This incident was restored after a page refresh. For security, previously generated private location links are not displayed again. Your contacts should use the original message they received.
                </p>
              )}

              {!wasIncidentRestored && shareLinks.length === 0 && !shareLinkError && (
                <p className="text-sm text-gray-500 mt-3">
                  No emergency contacts were available for link generation. You can add contacts from the Emergency Contacts page.
                </p>
              )}

              {notificationResults.emergencyContacts?.length > 0 && (
                <div className="mt-4 rounded-xl border border-[#f0e2df] bg-[#fffaf7] p-4">

                  <h5 className="text-sm font-bold text-[#5b0920]">
                    Automatic notification results
                  </h5>

                  <div className="mt-3 space-y-3">

                    {notificationResults.emergencyContacts.map((item, index) => (
                      <div
                        key={`${item.phoneNumber}-${index}`}
                        className="text-xs"
                      >

                        <p className="font-semibold text-gray-700">
                          {item.contactName || item.phoneNumber}
                        </p>

                        <div className="flex flex-wrap gap-2 mt-1">

                          {(item.channels || []).map((channel, channelIndex) => (
                            <span
                              key={`${channel.channel}-${channelIndex}`}
                              className={`rounded-full px-2.5 py-1 ${
                                channel.status === "submitted"
                                  ? "bg-green-100 text-green-800"
                                  : channel.status === "failed"
                                    ? "bg-red-100 text-red-800"
                                    : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              {channel.channel?.toUpperCase()}: {channel.status}
                            </span>
                          ))}

                        </div>

                        <p className="text-gray-500 mt-1">
                          Submitted means the provider accepted the request; it does not confirm delivery to the recipient.
                        </p>

                      </div>
                    ))}

                  </div>

                </div>
              )}

              <div className="space-y-4 mt-4">

                {shareLinks.map((item, index) => (

                  <div
                    key={`${item.contactPhone}-${index}`}
                    className="border border-pink-100 rounded-xl p-4"
                  >

                    <p className="font-semibold text-sm text-[#5b0920]">
                      {item.contactName}
                    </p>

                    <p className="text-xs text-gray-500 mt-1">
                      {item.contactPhone}
                    </p>

                    <p className="text-xs text-gray-600 mt-3 break-words leading-5">
                      {item.message}
                    </p>

                    {item.shareUrl && (
                      <a
                        href={item.shareUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="block text-xs text-[#91385d] underline mt-2 break-all"
                      >
                        View temporary location link
                      </a>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        copyEmergencyMessage(item.message, index)
                      }
                      className="w-full mt-3 bg-[#91385d] text-white py-2.5 rounded-lg text-sm font-semibold hover:bg-[#702746] transition"
                    >
                      {copiedIndex === index ? (
                        <span className="inline-flex items-center gap-2">
                          <CheckCircle size={16} />
                          Message Copied
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-2">
                          <Copy size={16} />
                          Copy Emergency Message
                        </span>
                      )}
                    </button>

                  </div>

                ))}

              </div>

            </div>

            {/* CANCEL ONLY WHILE THE INCIDENT IS OPEN */}
            {isIncidentOpen && (
              <>

                <button
                  type="button"
                  onClick={cancelSOS}
                  disabled={sosLoading}
                  className="w-full mt-6 bg-red-600 text-white py-3 rounded-xl font-semibold hover:bg-red-700 disabled:opacity-50 transition"
                >
                  {sosLoading ? "Please wait..." : "Cancel Emergency"}
                </button>

                <p className="text-xs text-gray-500 text-center mt-3">
                  Cancelling will close the incident and stop its location session.
                </p>

              </>
            )}

          </section>

        )}

        {/* SAFETY TOOLS */}
        <section
          id="safety-tools"
          className="mt-7 sm:mt-8 scroll-mt-28"
        >

          <h3 className="text-xl font-bold text-[#5b0920] mb-4">
            Your Safety Tools
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-4 sm:gap-5">

            {/* EMERGENCY CONTACTS */}
            <Link
              to="/contacts"
              className="block rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#91385d] focus:ring-offset-2"
            >

              <div className="h-full bg-[#fff9f6] rounded-2xl p-5 sm:p-6 border border-[#dfc0c2] shadow-md hover:shadow-lg hover:border-[#b77b87] transition">

                <div className="flex items-center justify-between">

                  <div className="w-12 h-12 rounded-xl bg-[#f5dce4] flex items-center justify-center">
                    <Users size={24} className="text-[#91385d]" />
                  </div>

                  <span className="text-[10px] sm:text-xs bg-[#fff4e2] text-[#95651b] px-3 py-1 rounded-full">
                    Emergency support
                  </span>

                </div>

                <h3 className="font-bold text-lg mt-4 text-[#5b0920]">
                  Emergency Contacts
                </h3>

                <p className="text-gray-700 text-sm mt-2 leading-6">
                  Add trusted people who can receive your emergency alerts.
                </p>

                <div className="flex items-center gap-2 mt-4 text-[#91385d] font-semibold text-sm">
                  <Phone size={16} />
                  Multiple trusted contacts
                </div>

                <div className="flex justify-end mt-3 text-[#91385d]">
                  <ChevronRight size={20} />
                </div>

              </div>

            </Link>

            {/* LOCATION SHARING */}
            <Link
              to="/location-sharing"
              className="block rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#91385d] focus:ring-offset-2"
            >

              <div className="h-full bg-[#fff9f6] rounded-2xl p-5 sm:p-6 border border-[#dfc0c2] shadow-md hover:shadow-lg hover:border-[#b77b87] transition">

                <div className="flex items-center justify-between">

                  <div className="w-12 h-12 rounded-xl bg-[#f5dce4] flex items-center justify-center">
                    <MapPin size={24} className="text-[#91385d]" />
                  </div>

                  <span className="text-[10px] sm:text-xs bg-[#fff4e2] text-[#95651b] px-3 py-1 rounded-full">
                    Location access
                  </span>

                </div>

                <h3 className="font-bold text-lg mt-4 text-[#5b0920]">
                  Location Sharing
                </h3>

                <p className="text-gray-700 text-sm mt-2 leading-6">
                  View your current location and securely share it with trusted contacts.
                </p>

                <div className="flex items-center gap-2 mt-4 text-[#91385d] font-semibold text-sm">
                  <ShieldCheck size={16} />
                  Private location access
                </div>

                <div className="flex justify-end mt-3 text-[#91385d]">
                  <ChevronRight size={20} />
                </div>

              </div>

            </Link>

            {/* SAFETY RESOURCES */}
            <Link
              to="/safety-resources"
              className="block rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#91385d] focus:ring-offset-2"
            >

              <div className="h-full bg-[#fff9f6] rounded-2xl p-5 sm:p-6 border border-[#dfc0c2] shadow-md hover:shadow-lg hover:border-[#b77b87] transition">

                <div className="flex items-center justify-between">

                  <div className="w-12 h-12 rounded-xl bg-[#f5dce4] flex items-center justify-center">
                    <ShieldCheck size={24} className="text-[#91385d]" />
                  </div>

                  <span className="text-[10px] sm:text-xs bg-[#fff4e2] text-[#95651b] px-3 py-1 rounded-full">
                    Nearby assistance
                  </span>

                </div>

                <h3 className="font-bold text-lg mt-4 text-[#5b0920]">
                  Safety Resources
                </h3>

                <p className="text-gray-700 text-sm mt-2 leading-6">
                  Find nearby support volunteers, verified safety resources, and important emergency helplines.
                </p>

                <div className="flex items-center gap-2 mt-4 text-[#91385d] font-semibold text-sm">
                  <MapPin size={16} />
                  Nearby support and safe zones
                </div>

                <div className="flex justify-end mt-3 text-[#91385d]">
                  <ChevronRight size={20} />
                </div>

              </div>

            </Link>

            {/* EMERGENCY HISTORY */}
            <Link
              to="/emergency-history"
              className="block rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#91385d] focus:ring-offset-2"
            >
              <div className="h-full bg-[#fff9f6] rounded-2xl p-5 sm:p-6 border border-[#dfc0c2] shadow-md hover:shadow-lg hover:border-[#b77b87] transition">
                <div className="flex items-center justify-between">
                  <div className="w-12 h-12 rounded-xl bg-[#f5dce4] flex items-center justify-center">
                    <History size={24} className="text-[#91385d]" />
                  </div>
                  <span className="text-[10px] sm:text-xs bg-[#fff4e2] text-[#95651b] px-3 py-1 rounded-full">
                    Past incidents
                  </span>
                </div>

                <h3 className="font-bold text-lg mt-4 text-[#5b0920]">
                  Emergency History
                </h3>

                <p className="text-gray-700 text-sm mt-2 leading-6">
                  View your previous SOS alerts, incident dates, locations, and response statuses.
                </p>

                <div className="flex items-center gap-2 mt-4 text-[#91385d] font-semibold text-sm">
                  <BellRing size={16} />
                  Your emergency records
                </div>

                <div className="flex justify-end mt-3 text-[#91385d]">
                  <ChevronRight size={20} />
                </div>
              </div>
            </Link>

          </div>

        </section>

        {/* HELP & SUPPORT */}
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
                    Have a question about using GOVINDRAKSHA or need help with your account? Reach out to our support team by email. We welcome your questions and feedback.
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
                  For platform-related questions and feedback. Email support is not an emergency response service.
                </p>
              </div>
            </div>

            <div className="mt-6 rounded-xl bg-[#fff0e8] border border-[#f0d6c8] px-4 py-3 text-sm text-[#70404a] leading-6">
              <strong>In an immediate emergency:</strong> Use the SOS feature and contact local emergency services or your trusted contacts. Do not wait for an email reply.
            </div>
          </div>
        </section>

      </main>

      {/* WOMEN DASHBOARD FOOTER */}
      <footer className="mt-10 bg-[#3f0618] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-10 py-8 sm:py-10">
          <div className="grid grid-cols-1 md:grid-cols-[1.4fr_1fr_1fr] gap-8">
            <div>
              <p className="text-xl font-bold tracking-wide text-[#f2dba8]">GOVINDRAKSHA</p>
              <p className="mt-3 max-w-md text-sm leading-6 text-pink-100/80">
                A platform designed to help women connect with trusted support and access safety resources when they need them.
              </p>
            </div>

            <div>
              <h4 className="font-semibold text-[#f2dba8]">Quick links</h4>
              <div className="mt-3 flex flex-col items-start gap-2 text-sm text-pink-100/85">
                <a href="#safety-tools" className="hover:text-white transition">Your Safety Tools</a>
                <a href="#support" className="hover:text-white transition">Help & Support</a>
                <Link to="/profile" className="hover:text-white transition">My Profile</Link>
                <Link to="/contacts" className="hover:text-white transition">My Contacts</Link>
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

function MobileLink({ to, icon, onClick, children }) {
  return (
    <Link
      to={to}
      onClick={onClick}
      className="flex items-center gap-3 text-left px-4 py-3 rounded-xl text-white font-semibold hover:bg-white/10"
    >
      <span className="text-[#f2dba8]">
        {icon}
      </span>
      {children}
    </Link>
  );
}

function MobileAnchor({ href, icon, onClick, children }) {
  return (
    <a
      href={href}
      onClick={onClick}
      className="flex items-center gap-3 text-left px-4 py-3 rounded-xl text-white font-semibold hover:bg-white/10"
    >
      <span className="text-[#f2dba8]">
        {icon}
      </span>
      {children}
    </a>
  );
}

export default Dashboard;
