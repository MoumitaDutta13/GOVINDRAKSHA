import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

import {
  ArrowLeft,
  MapPin,
  LocateFixed,
  ShieldCheck,
  AlertCircle,
  RefreshCw,
  Navigation,
  Signal,
  CircleStop,
  Clock,
  Crosshair,
  Users,
  Copy,
  Check,
  Share2,
  Link2
} from "lucide-react";

import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Circle,
  useMap
} from "react-leaflet";

import "leaflet/dist/leaflet.css";
import L from "leaflet";

import BrandHeader from "../components/BrandHeader";

// Fix default Leaflet marker icons in Vite
delete L.Icon.Default.prototype._getIconUrl;

L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png"
});

// Update map when the user's location changes
function MapUpdater({ location }) {
  const map = useMap();

  useEffect(() => {
    if (location) {
      map.setView(
        [location.latitude, location.longitude],
        Math.max(map.getZoom(), 16),
        { animate: true }
      );
    }
  }, [location, map]);

  return null;
}

function LocationSharing() {
  const [location, setLocation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [tracking, setTracking] = useState(false);
  const [isSosTracking, setIsSosTracking] = useState(false);
  const [error, setError] = useState("");
  const [trackingMessage, setTrackingMessage] = useState("");
  const [permissionStatus, setPermissionStatus] =
    useState("Checking permission...");
  const [lastUpdated, setLastUpdated] = useState(null);

  // Trusted contact sharing states
  const [contacts, setContacts] = useState([]);
  const [contactsLoading, setContactsLoading] = useState(false);
  const [shareLinks, setShareLinks] = useState([]);
  const [generatingLinks, setGeneratingLinks] = useState(false);
  const [shareMessage, setShareMessage] = useState("");
  const [shareError, setShareError] = useState("");
  const [copiedIndex, setCopiedIndex] = useState(null);

  const watchIdRef = useRef(null);
  const mountedRef = useRef(false);
  const locationRef = useRef(null);
  const requestIdRef = useRef(0);
  const sessionIdRef = useRef(null);
  const stoppingRef = useRef(false);
  const isSosTrackingRef = useRef(false);

  // Get authentication token
  const getAuthToken = () => {
    return localStorage.getItem("token");
  };

  // Send authenticated requests to the backend
  const locationAPI = async (endpoint, method, data) => {
    const token = getAuthToken();

    if (!token) {
      throw new Error("Your login session has expired. Please log in again.");
    }

    const response = await fetch(endpoint, {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: data ? JSON.stringify(data) : undefined
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.message || "Unable to complete the location request."
      );
    }

    return result;
  };

  // Load saved emergency contacts
  const loadContacts = async () => {
    setContactsLoading(true);
    setShareError("");

    try {
      const result = await locationAPI("/api/contacts", "GET");

      const contactList =
        result.contacts ||
        result.data?.contacts ||
        result.data ||
        [];

      setContacts(Array.isArray(contactList) ? contactList : []);
    } catch (err) {
      setShareError(err.message);
    } finally {
      setContactsLoading(false);
    }
  };

  // Update location on the page
  const updateLocationOnPage = (position) => {
    const newLocation = {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
      accuracy: position.coords.accuracy
    };

    locationRef.current = newLocation;

    setLocation(newLocation);
    setLastUpdated(new Date());
    setError("");
    setPermissionStatus("Location access granted");

    return newLocation;
  };

  // Start browser location updates for an existing or newly-created session.
  // SOS sessions are owned by the emergency incident, not by this page.
  const startWatchingSession = (sessionId, sosMode = false) => {
    if (!sessionId || !navigator.geolocation) return;

    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }

    sessionIdRef.current = sessionId;
    isSosTrackingRef.current = sosMode;
    setIsSosTracking(sosMode);
    setTracking(true);

    const watchId = navigator.geolocation.watchPosition(
      async (position) => {
        if (!mountedRef.current || sessionIdRef.current !== sessionId) return;

        const newLocation = updateLocationOnPage(position);

        try {
          await locationAPI(
            `/api/location/update/${sessionId}`,
            "PUT",
            newLocation
          );

          if (mountedRef.current) {
            setTrackingMessage(
              sosMode
                ? "SOS is active. Your live location is being updated automatically."
                : "Your live location is being updated on the server."
            );
          }
        } catch (err) {
          if (mountedRef.current) {
            setError(`Location detected, but server update failed: ${err.message}`);
            setTrackingMessage("Your latest location has not been confirmed by the server.");
          }
        }
      },
      (locationError) => {
        if (!mountedRef.current) return;

        setError(getLocationError(locationError));

        if (sosMode) {
          setTracking(true);
          // Do not close an SOS location session because one browser location
          // reading failed. The emergency remains active and can be retried.
          setTrackingMessage(
            "Your SOS remains active, but this browser could not obtain a new location update. Check location permission and device GPS."
          );
          return;
        }

        setTracking(false);
        setTrackingMessage("Location tracking was interrupted.");

        if (watchIdRef.current !== null) {
          navigator.geolocation.clearWatch(watchIdRef.current);
          watchIdRef.current = null;
        }

        locationAPI(`/api/location/stop/${sessionId}`, "PUT")
          .then(() => {
            if (sessionIdRef.current === sessionId) {
              sessionIdRef.current = null;
              isSosTrackingRef.current = false;
              setIsSosTracking(false);
              setShareLinks([]);
              setShareMessage("");
            }
          })
          .catch((err) => {
            if (mountedRef.current) {
              setError(`Tracking stopped, but the server session could not be closed: ${err.message}`);
            }
          });
      },
      {
        enableHighAccuracy: true,
        timeout: 30000,
        maximumAge: 5000
      }
    );

    watchIdRef.current = watchId;
    setTrackingMessage(
      sosMode
        ? "Active SOS detected. Live location tracking has resumed automatically."
        : "Location session started. Sending live updates to the server."
    );
  };

  // Check browser permission and restore an active SOS location session.
  useEffect(() => {
    mountedRef.current = true;

    const restoreActiveSosLocation = async () => {
      try {
        if (!navigator.geolocation) {
          setPermissionStatus("Location not supported");
          return;
        }

        if (navigator.permissions?.query) {
          try {
            const permissionResult = await navigator.permissions.query({
              name: "geolocation"
            });

            if (!mountedRef.current) return;

            const updateStatus = () => {
              if (!mountedRef.current) return;

              if (permissionResult.state === "granted") {
                setPermissionStatus("Location access granted");
              } else if (permissionResult.state === "denied") {
                setPermissionStatus("Location access denied");
              } else {
                setPermissionStatus("Permission not requested yet");
              }
            };

            updateStatus();
            permissionResult.addEventListener("change", updateStatus);
          } catch {
            if (mountedRef.current) {
              setPermissionStatus("Permission status unavailable");
            }
          }
        } else {
          setPermissionStatus("Permission status unavailable");
        }

        // The Dashboard creates the session before creating the SOS incident.
        // When this page opens, recover that same session instead of asking
        // the woman to start location sharing manually.
        const activeResult = await locationAPI("/api/emergency/active", "GET");

        if (!mountedRef.current) return;

        const incident = activeResult.incident;
        const session = activeResult.locationSession;

        if (!incident || !session?._id || !session.isActive) {
          return;
        }

        const savedLocation = session.location;
        if (
          savedLocation &&
          Number.isFinite(savedLocation.latitude) &&
          Number.isFinite(savedLocation.longitude)
        ) {
          const restoredLocation = {
            latitude: savedLocation.latitude,
            longitude: savedLocation.longitude,
            accuracy: savedLocation.accuracy ?? 0
          };

          locationRef.current = restoredLocation;
          setLocation(restoredLocation);
        }

        if (session.lastUpdated) {
          setLastUpdated(new Date(session.lastUpdated));
        }

        if (!window.isSecureContext) {
          setError("Your SOS is active, but this page needs HTTPS (or localhost) to resume browser location updates.");
          setTrackingMessage("The existing SOS location session was found, but live browser tracking cannot resume in this connection.");
          return;
        }

        sessionIdRef.current = session._id;
        isSosTrackingRef.current = true;
        setIsSosTracking(true);
        startWatchingSession(session._id, true);
      } catch (err) {
        if (mountedRef.current) {
          console.error("SOS location restoration error:", err);
          setError(`Unable to restore your active SOS location session: ${err.message}`);
        }
      }
    };

    restoreActiveSosLocation();

    return () => {
      mountedRef.current = false;
      requestIdRef.current += 1;

      if (watchIdRef.current !== null) {
        navigator.geolocation?.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }

      // Leaving this page must not stop a location session owned by an
      // active SOS incident. Manual sessions are still closed on page exit.
      const sessionId = sessionIdRef.current;
      const token = getAuthToken();

      if (sessionId && token && !isSosTrackingRef.current) {
        fetch(`/api/location/stop/${sessionId}`, {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`
          },
          keepalive: true
        }).catch(() => {});
      }
    };
  }, []);

  // Load contacts when the page opens
  useEffect(() => {
    loadContacts();
  }, []);

  // Convert browser errors into readable messages
  const getLocationError = (locationError) => {
    if (locationError.code === 1) {
      return "Location permission was denied. Please allow location access in your browser settings.";
    }

    if (locationError.code === 2) {
      return "Your device could not determine your location. Check your phone's location settings and try again.";
    }

    if (locationError.code === 3) {
      return "Your location request took too long. Please check your GPS and internet connection, then try again.";
    }

    return "Unable to access your current location. Please try again.";
  };

  // Stop browser tracking and backend session
  const stopTracking = async () => {
    if (isSosTrackingRef.current) {
      setError("Live location tracking cannot be stopped manually while an SOS emergency is active. Cancel or resolve the emergency to end SOS tracking.");
      return;
    }

    if (stoppingRef.current) return;

    stoppingRef.current = true;

    if (watchIdRef.current !== null) {
      navigator.geolocation?.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }

    setTracking(false);
    setTrackingMessage("Stopping location session...");

    const sessionId = sessionIdRef.current;

    try {
      if (sessionId) {
        await locationAPI(
          `/api/location/stop/${sessionId}`,
          "PUT"
        );
      }

      sessionIdRef.current = null;

      // Shared links become unusable when the session ends
      setShareLinks([]);
      setShareMessage("");
      setShareError("");

      if (mountedRef.current) {
        setTrackingMessage(
          "Location session stopped successfully. Your temporary sharing links are no longer active."
        );
        setError("");
      }
    } catch (err) {
      if (mountedRef.current) {
        setError(
          `Browser tracking has stopped, but the backend could not confirm session closure: ${err.message}`
        );
        setTrackingMessage("");
      }
    } finally {
      stoppingRef.current = false;
    }
  };

  // Request current location
  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      setError("Your browser does not support location access.");
      return;
    }

    if (!window.isSecureContext) {
      setError("Location access requires a secure HTTPS connection.");
      return;
    }

    const requestId = ++requestIdRef.current;

    setLoading(true);
    setError("");
    setTrackingMessage("");

    navigator.geolocation.getCurrentPosition(
      (position) => {
        if (
          !mountedRef.current ||
          requestId !== requestIdRef.current
        ) return;

        updateLocationOnPage(position);
        setLoading(false);
      },
      (firstError) => {
        if (
          !mountedRef.current ||
          requestId !== requestIdRef.current
        ) return;

        if (firstError.code === 1) {
          setError(getLocationError(firstError));
          setPermissionStatus("Location access denied");
          setLoading(false);
          return;
        }

        navigator.geolocation.getCurrentPosition(
          (position) => {
            if (
              !mountedRef.current ||
              requestId !== requestIdRef.current
            ) return;

            updateLocationOnPage(position);
            setLoading(false);
          },
          (secondError) => {
            if (
              !mountedRef.current ||
              requestId !== requestIdRef.current
            ) return;

            setError(getLocationError(secondError));
            setLoading(false);
          },
          {
            enableHighAccuracy: true,
            timeout: 30000,
            maximumAge: 10000
          }
        );
      },
      {
        enableHighAccuracy: false,
        timeout: 12000,
        maximumAge: 60000
      }
    );
  };

  // Start backend session and live browser updates
  const startTracking = async () => {
    if (!locationRef.current) {
      setError("Please detect your current location first.");
      return;
    }

    if (!navigator.geolocation) {
      setError("Your browser does not support location access.");
      return;
    }

    if (!window.isSecureContext) {
      setError("Location tracking requires HTTPS.");
      return;
    }

    if (watchIdRef.current !== null || sessionIdRef.current) {
      return;
    }

    setError("");
    setShareError("");
    setShareMessage("");
    setShareLinks([]);
    setTrackingMessage("Starting secure location session...");

    try {
      const result = await locationAPI(
        "/api/location/start",
        "POST",
        locationRef.current
      );

      const sessionId = result.session?._id;

      if (!sessionId) {
        throw new Error("The backend did not return a session ID.");
      }

      if (!mountedRef.current) {
        const token = getAuthToken();

        fetch(`/api/location/stop/${sessionId}`, {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`
          },
          keepalive: true
        }).catch(() => {});

        return;
      }

      sessionIdRef.current = sessionId;

      startWatchingSession(sessionId, false);

    } catch (err) {
      setError(err.message);
      setTrackingMessage("");
      setTracking(false);
      sessionIdRef.current = null;
    }
  };

  // Generate temporary links for saved emergency contacts
  const generateShareLinks = async () => {
    const sessionId = sessionIdRef.current;

    if (!tracking || !sessionId) {
      setShareError("Please start live location updates first.");
      return;
    }

    if (contacts.length === 0) {
      setShareError("Please add an emergency contact first.");
      return;
    }

    setGeneratingLinks(true);
    setShareError("");
    setShareMessage("");
    setShareLinks([]);

    try {
      const result = await locationAPI(
        `/api/location-share/create/${sessionId}`,
        "POST"
      );

      const generatedLinks = (result.shareLinks || []).map((item) => ({
        ...item,
        url: `${window.location.origin}/shared-location/${item.accessToken}`
      }));

      setShareLinks(generatedLinks);
      setShareMessage(
        result.message || "Temporary location links created successfully."
      );
    } catch (err) {
      setShareError(err.message);
    } finally {
      setGeneratingLinks(false);
    }
  };

  // Copy a generated link
  const copyShareLink = async (url, index) => {
    try {
      await navigator.clipboard.writeText(url);

      setCopiedIndex(index);

      setTimeout(() => {
        setCopiedIndex((current) =>
          current === index ? null : current
        );
      }, 2000);
    } catch {
      setShareError(
        "Unable to copy the link automatically. Please copy it manually."
      );
    }
  };

  const formatLastUpdated = () => {
    if (!lastUpdated) return "Not available yet";

    return lastUpdated.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    });
  };

  const formatExpiry = (date) => {
    if (!date) return "2 hours after creation";

    return new Date(date).toLocaleString([], {
      dateStyle: "medium",
      timeStyle: "short"
    });
  };

  return (
    <div className="min-h-screen bg-[#fffaf7] text-gray-800">

      {/* NAVBAR */}
      <nav className="bg-white border-b border-pink-100 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-3 flex items-center justify-between gap-4">
          <BrandHeader />
          <Link
            to="/dashboard"
            aria-label="Back to dashboard"
            className="inline-flex items-center gap-2 rounded-full bg-[#91385d] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#702746] shrink-0"
          >
            <ArrowLeft size={17} />
            <span>Dashboard</span>
          </Link>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-4 sm:px-8 py-5 sm:py-10">

        {/* PAGE HEADING */}
        <section className="mb-5 sm:mb-7">
          <p className="text-xs font-semibold tracking-widest text-[#a46a77]">
            YOUR LOCATION, YOUR CONTROL
          </p>

          <h2 className="text-2xl sm:text-4xl font-bold text-[#5b0920] mt-2">
            Location Sharing
          </h2>

          <p className="text-sm sm:text-base text-gray-500 mt-2 max-w-2xl leading-6">
            Access your current location, view it on the map, and
            securely share temporary access with your trusted contacts.
          </p>
        </section>

        {/* LOCATION STATUS AND CONTROLS */}
        <section className="bg-white border border-pink-100 rounded-2xl sm:rounded-3xl shadow-sm p-4 sm:p-7">

          <div className="flex items-start gap-3">
            <div className="w-11 h-11 shrink-0 rounded-xl bg-[#fbeaf0] flex items-center justify-center text-[#91385d]">
              <MapPin size={23} />
            </div>

            <div className="flex-1 min-w-0">
              <h3 className="text-base sm:text-lg font-bold text-[#5b0920]">
                Your Current Location
              </h3>

              <p className="text-xs sm:text-sm text-gray-500 mt-1">
                {isSosTracking ? "Your active SOS is sharing location updates automatically." : "Access your current location and securely share it with trusted contacts."}
              </p>
            </div>
          </div>

          {/* PERMISSION STATUS */}
          <div className="mt-4 bg-[#fffaf7] border border-[#f2e5e3] rounded-xl p-3 flex items-center gap-2">
            <ShieldCheck
              size={19}
              className="text-[#91385d] shrink-0"
            />

            <div className="min-w-0">
              <p className="text-xs text-gray-500">
                Browser permission status
              </p>

              <p className="text-sm font-semibold text-[#5b0920] break-words">
                {permissionStatus}
              </p>
            </div>
          </div>

          {/* LOCATION BUTTONS */}
          <div className="flex flex-col sm:flex-row gap-3 mt-5">
            <button
              onClick={getCurrentLocation}
              disabled={loading || tracking}
              className="w-full sm:flex-1 inline-flex items-center justify-center gap-2 bg-[#91385d] text-white px-5 py-3 rounded-xl font-semibold hover:bg-[#702746] disabled:opacity-60 transition"
            >
              {loading ? (
                <RefreshCw size={19} className="animate-spin" />
              ) : (
                <LocateFixed size={19} />
              )}

              {loading
                ? "Finding your location..."
                : location
                  ? "Refresh My Location"
                  : "Use My Current Location"}
            </button>

            {!tracking ? (
              <button
                onClick={startTracking}
                disabled={!location || loading || isSosTracking}
                className="w-full sm:flex-1 inline-flex items-center justify-center gap-2 border border-[#91385d] text-[#91385d] px-5 py-3 rounded-xl font-semibold hover:bg-[#fbeaf0] disabled:opacity-40 disabled:cursor-not-allowed transition"
              >
                <Navigation size={18} />
                Start Live Updates
              </button>
            ) : isSosTracking ? (
              <div className="w-full sm:flex-1 inline-flex items-center justify-center gap-2 bg-green-50 border border-green-200 text-green-800 px-5 py-3 rounded-xl font-semibold">
                <Signal size={18} />
                SOS Live Tracking Active
              </div>
            ) : (
              <button
                onClick={stopTracking}
                className="w-full sm:flex-1 inline-flex items-center justify-center gap-2 bg-red-50 border border-red-200 text-red-700 px-5 py-3 rounded-xl font-semibold hover:bg-red-100 transition"
              >
                <CircleStop size={19} />
                Stop Live Updates
              </button>
            )}
          </div>

          {/* ERROR MESSAGE */}
          {error && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 bg-red-50 border border-red-100 text-red-700 rounded-xl p-3 sm:p-4 text-sm leading-6"
            >
              <AlertCircle
                size={19}
                className="shrink-0 mt-0.5"
              />
              <p>{error}</p>
            </div>
          )}

          {/* TRACKING STATUS */}
          {trackingMessage && (
            <div className="mt-4 flex items-start gap-2 bg-[#f0f8f1] border border-green-100 text-green-800 rounded-xl p-3 text-sm">
              <Signal size={18} className="shrink-0 mt-0.5" />
              <p>{trackingMessage}</p>
            </div>
          )}

          {/* LOCATION DETAILS */}
          {location && (
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3">

              <LocationDetail
                label="Latitude"
                value={location.latitude.toFixed(6)}
              />

              <LocationDetail
                label="Longitude"
                value={location.longitude.toFixed(6)}
              />

              <LocationDetail
                label="Accuracy"
                value={`Approximately ${Math.round(location.accuracy)} metres`}
              />

            </div>
          )}

          {/* LAST UPDATED */}
          <div className="mt-4 flex items-center gap-2 text-xs text-gray-500">
            <Clock size={15} />
            Last updated: {formatLastUpdated()}
          </div>

        </section>

        {/* TRUSTED CONTACT LOCATION SHARING */}
        <section className="mt-5 sm:mt-7 bg-white border border-pink-100 rounded-2xl sm:rounded-3xl shadow-sm p-4 sm:p-7">

          <div className="flex items-start gap-3">
            <div className="w-11 h-11 shrink-0 rounded-xl bg-[#fbeaf0] flex items-center justify-center text-[#91385d]">
              <Users size={23} />
            </div>

            <div className="flex-1 min-w-0">
              <h3 className="text-base sm:text-lg font-bold text-[#5b0920]">
                Share Location with Trusted Contacts
              </h3>

              <p className="text-xs sm:text-sm text-gray-500 mt-1 leading-5">
                Generate private, temporary links so your saved
                emergency contacts can view your live location.
              </p>
            </div>
          </div>

          {/* CONTACT COUNT */}
          <div className="mt-5 bg-[#fffaf7] border border-[#f2e5e3] rounded-xl p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs text-gray-500">
                  Saved emergency contacts
                </p>

                <p className="text-xl font-bold text-[#5b0920] mt-1">
                  {contactsLoading ? "Loading..." : contacts.length}
                </p>
              </div>

              <button
                type="button"
                onClick={loadContacts}
                disabled={contactsLoading}
                className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#91385d] hover:underline disabled:opacity-50"
              >
                <RefreshCw
                  size={15}
                  className={contactsLoading ? "animate-spin" : ""}
                />
                Refresh contacts
              </button>
            </div>
          </div>

          {/* CONTACT LIST */}
          {contactsLoading ? (
            <p className="text-sm text-gray-500 mt-4">
              Loading your emergency contacts...
            </p>
          ) : contacts.length > 0 ? (
            <div className="mt-4 space-y-2">
              {contacts.map((contact) => (
                <div
                  key={contact._id}
                  className="flex items-center gap-3 border border-pink-100 rounded-xl p-3"
                >
                  <div className="w-9 h-9 shrink-0 rounded-full bg-[#fbeaf0] flex items-center justify-center text-[#91385d]">
                    <Users size={17} />
                  </div>

                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#5b0920]">
                      {contact.name}
                    </p>

                    <p className="text-xs text-gray-500">
                      {contact.phoneNumber}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-4 bg-[#fffaf7] border border-dashed border-[#e8cbd5] rounded-xl p-4 text-center">
              <p className="text-sm font-semibold text-[#5b0920]">
                No emergency contacts found
              </p>

              <p className="text-xs text-gray-500 mt-1">
                Add trusted contacts before generating location links.
              </p>

              <Link
                to="/contacts"
                className="inline-flex items-center gap-2 mt-3 text-sm font-semibold text-[#91385d] hover:underline"
              >
                Add Emergency Contacts
              </Link>
            </div>
          )}

          {/* GENERATE LINKS BUTTON */}
          <button
            type="button"
            onClick={generateShareLinks}
            disabled={
              !tracking ||
              generatingLinks ||
              contactsLoading ||
              contacts.length === 0
            }
            className="w-full mt-5 inline-flex items-center justify-center gap-2 bg-[#91385d] text-white px-5 py-3 rounded-xl font-semibold hover:bg-[#702746] disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            {generatingLinks ? (
              <RefreshCw size={18} className="animate-spin" />
            ) : (
              <Share2 size={18} />
            )}

            {generatingLinks
              ? "Generating secure links..."
              : "Generate Location Sharing Links"}
          </button>

          {!tracking && (
            <p className="text-xs text-gray-500 text-center mt-2">
              Start live location updates before generating sharing links.
            </p>
          )}

          {/* SHARE SUCCESS MESSAGE */}
          {shareMessage && (
            <div className="mt-4 flex items-start gap-2 bg-green-50 border border-green-100 text-green-800 rounded-xl p-3 text-sm">
              <Check size={18} className="shrink-0 mt-0.5" />
              <p>{shareMessage}</p>
            </div>
          )}

          {/* SHARE ERROR MESSAGE */}
          {shareError && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 bg-red-50 border border-red-100 text-red-700 rounded-xl p-3 text-sm"
            >
              <AlertCircle size={18} className="shrink-0 mt-0.5" />
              <p>{shareError}</p>
            </div>
          )}

          {/* GENERATED LINKS */}
          {shareLinks.length > 0 && tracking && (
            <div className="mt-6">

              <div className="flex items-center gap-2 mb-3">
                <Link2 size={19} className="text-[#91385d]" />

                <h4 className="font-bold text-[#5b0920]">
                  Your Temporary Sharing Links
                </h4>
              </div>

              <p className="text-xs text-gray-500 mb-4 leading-5">
                Copy each link and send it to the corresponding trusted
                contact. Anyone with a link can view the shared location
                until the link expires or the session ends.
              </p>

              <div className="space-y-4">
                {shareLinks.map((item, index) => (
                  <div
                    key={`${item.contactPhone}-${index}`}
                    className="border border-pink-100 rounded-xl p-4 bg-[#fffaf7]"
                  >

                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-bold text-sm text-[#5b0920]">
                          {item.contactName}
                        </p>

                        <p className="text-xs text-gray-500 mt-1">
                          {item.contactPhone}
                        </p>
                      </div>

                      <span className="text-[10px] font-semibold bg-green-50 text-green-700 px-2.5 py-1 rounded-full">
                        Active link
                      </span>
                    </div>

                    <div className="mt-3 bg-white border border-pink-100 rounded-lg p-3">
                      <p className="text-xs text-gray-600 break-all leading-5">
                        {item.url}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => copyShareLink(item.url, index)}
                      className="w-full mt-3 inline-flex items-center justify-center gap-2 bg-[#91385d] text-white px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-[#702746] transition"
                    >
                      {copiedIndex === index ? (
                        <>
                          <Check size={17} />
                          Link Copied
                        </>
                      ) : (
                        <>
                          <Copy size={17} />
                          Copy Link
                        </>
                      )}
                    </button>

                    <p className="text-[11px] text-gray-500 mt-2">
                      Expires: {formatExpiry(item.expiresAt)}
                    </p>

                  </div>
                ))}
              </div>

            </div>
          )}

        </section>

        {/* MAP */}
        <section className="mt-5 sm:mt-7 bg-white border border-pink-100 rounded-2xl sm:rounded-3xl shadow-sm p-3 sm:p-6">

          <div className="mb-3 sm:mb-4">
            <h3 className="text-base sm:text-lg font-bold text-[#5b0920]">
              Location Map
            </h3>

            <p className="text-xs sm:text-sm text-gray-500 mt-1">
              {location
                ? "Your detected position is shown below."
                : "Your map will appear here after your location is detected."}
            </p>
          </div>

          {location ? (
            <div className="h-[300px] sm:h-[450px] rounded-xl overflow-hidden relative z-0">

              <MapContainer
                center={[
                  location.latitude,
                  location.longitude
                ]}
                zoom={16}
                scrollWheelZoom={true}
                className="h-full w-full"
              >

                <MapUpdater location={location} />

                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                <Marker
                  position={[
                    location.latitude,
                    location.longitude
                  ]}
                >
                  <Popup>
                    Your current location
                  </Popup>
                </Marker>

                <Circle
                  center={[
                    location.latitude,
                    location.longitude
                  ]}
                  radius={location.accuracy}
                  pathOptions={{
                    color: "#91385d",
                    fillColor: "#d98ba8",
                    fillOpacity: 0.15
                  }}
                />

              </MapContainer>
            </div>
          ) : (
            <div className="h-[240px] sm:h-[350px] bg-[#fffaf7] border border-dashed border-[#e8cbd5] rounded-xl flex flex-col items-center justify-center text-center px-5">

              <div className="w-14 h-14 rounded-full bg-[#fbeaf0] flex items-center justify-center text-[#91385d]">
                <Crosshair size={27} />
              </div>

              <p className="font-semibold text-sm sm:text-base text-[#5b0920] mt-3">
                Location not available yet
              </p>

              <p className="text-xs sm:text-sm text-gray-500 mt-2 max-w-sm">
                Press "Use My Current Location" above to detect
                your position and display it on the map.
              </p>

            </div>
          )}

        </section>

        {/* PRIVACY INFORMATION */}
        <section className="mt-5 sm:mt-7 bg-[#f8eee9] rounded-2xl sm:rounded-3xl p-4 sm:p-7">

          <div className="flex items-start gap-3">
            <ShieldCheck
              size={24}
              className="text-[#91385d] shrink-0 mt-1"
            />

            <div>
              <h3 className="font-bold text-[#5b0920]">
                Your Privacy Matters
              </h3>

              <p className="text-xs sm:text-sm text-gray-600 mt-2 leading-6">
                Location access begins only when you request it.
                When live updates are active, your coordinates are
                sent to the GOVINDRAKSHA server. Temporary access
                links are generated only for your saved emergency
                contacts. Each link expires after two hours, and
                access ends when you stop the location session.
              </p>

              <p className="text-xs text-gray-500 mt-2">
                Only share these private links with people you trust.
                Stop live updates whenever you no longer need them.
              </p>
            </div>
          </div>

        </section>

        {/* FOOTER */}
        <footer className="text-center text-xs text-gray-400 mt-8 sm:mt-12 pb-4">
          © 2026 GOVINDRAKSHA. Every Draupadi deserves a Govind.
        </footer>

      </main>
    </div>
  );
}

// Reusable location detail card
function LocationDetail({ label, value }) {
  return (
    <div className="bg-[#fffaf7] border border-[#f2e5e3] rounded-xl p-4 min-w-0">
      <p className="text-xs text-gray-500 font-medium">
        {label}
      </p>

      <p className="text-sm font-bold text-[#5b0920] mt-2 break-words">
        {value}
      </p>
    </div>
  );
}

export default LocationSharing;