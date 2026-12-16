import { useState } from "react";
import { Link } from "react-router-dom";

import {
  ArrowLeft,
  ShieldCheck,
  Phone,
  MapPin,
  Users,
  AlertTriangle,
  Car,
  Eye,
  HeartHandshake,
  Navigation,
  RefreshCw,
  MapPinned,
  Building2,
  Hospital,
  Shield,
  Clock,
  LocateFixed
} from "lucide-react";

import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Circle
} from "react-leaflet";

import L from "leaflet";
import "leaflet/dist/leaflet.css";

import BrandHeader from "../components/BrandHeader";

/* --------------------------------------------------
   MAP MARKER ICONS
-------------------------------------------------- */

const userIcon = L.divIcon({
  className: "",
  html: `
    <div style="
      width: 22px;
      height: 22px;
      background: #2563eb;
      border: 4px solid white;
      border-radius: 50%;
      box-shadow: 0 2px 8px rgba(0,0,0,0.35);
    "></div>
  `,
  iconSize: [22, 22],
  iconAnchor: [11, 11]
});

const responderIcon = L.divIcon({
  className: "",
  html: `
    <div style="
      width: 30px;
      height: 30px;
      background: #91385d;
      border: 3px solid white;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-size: 15px;
      font-weight: bold;
      box-shadow: 0 2px 8px rgba(0,0,0,0.3);
    ">R</div>
  `,
  iconSize: [30, 30],
  iconAnchor: [15, 15]
});

const resourceIcon = L.divIcon({
  className: "",
  html: `
    <div style="
      width: 30px;
      height: 30px;
      background: #15803d;
      border: 3px solid white;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-size: 15px;
      font-weight: bold;
      box-shadow: 0 2px 8px rgba(0,0,0,0.3);
    ">S</div>
  `,
  iconSize: [30, 30],
  iconAnchor: [15, 15]
});

/* --------------------------------------------------
   MAIN COMPONENT
-------------------------------------------------- */

function SafetyResources() {
  const [userLocation, setUserLocation] = useState(null);

  const [responders, setResponders] = useState([]);
  const [resources, setResources] = useState([]);

  const [loading, setLoading] = useState(false);
  const [locationError, setLocationError] = useState("");
  const [dataError, setDataError] = useState("");

  const [hasSearched, setHasSearched] = useState(false);

  /* --------------------------------------------------
     FETCH NEARBY SUPPORT TEAMS AND SAFE ZONES
  -------------------------------------------------- */

  const findNearbyPlaces = async (latitude, longitude) => {
    const token = localStorage.getItem("token");

    if (!token) {
      setDataError("Your session has expired. Please log in again.");
      setLoading(false);
      return;
    }

    const headers = {
      Authorization: `Bearer ${token}`
    };

    const query = `latitude=${latitude}&longitude=${longitude}`;

    try {
      const [responderResponse, resourceResponse] =
        await Promise.all([
          fetch(`/api/responder/nearby?${query}`, {
            method: "GET",
            headers
          }),

          fetch(`/api/safety-resources/nearby?${query}`, {
            method: "GET",
            headers
          })
        ]);

      const responderData = await responderResponse.json();
      const resourceData = await resourceResponse.json();

      if (!responderResponse.ok) {
        throw new Error(
          responderData.message ||
          "Unable to load nearby support teams."
        );
      }

      if (!resourceResponse.ok) {
        throw new Error(
          resourceData.message ||
          "Unable to load nearby safety resources."
        );
      }

      setResponders(
        Array.isArray(responderData.responders)
          ? responderData.responders
          : []
      );

      setResources(
        Array.isArray(resourceData.resources)
          ? resourceData.resources
          : []
      );

      setDataError("");
    } catch (error) {
      console.error("Nearby safety resources error:", error);

      setDataError(
        error.message ||
        "Something went wrong while loading nearby locations."
      );

      setResponders([]);
      setResources([]);
    } finally {
      setLoading(false);
    }
  };

  /* --------------------------------------------------
     GET USER'S CURRENT LOCATION
  -------------------------------------------------- */

  const handleFindNearby = () => {
    if (!navigator.geolocation) {
      setLocationError(
        "Your browser does not support location services."
      );
      return;
    }

    setLoading(true);
    setLocationError("");
    setDataError("");

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const latitude = position.coords.latitude;
        const longitude = position.coords.longitude;

        setUserLocation({
          latitude,
          longitude
        });

        setHasSearched(true);

        findNearbyPlaces(latitude, longitude);
      },

      (error) => {
        setLoading(false);

        if (error.code === error.PERMISSION_DENIED) {
          setLocationError(
            "Location permission was denied. Please allow location access in your browser settings and try again."
          );
        } else if (error.code === error.POSITION_UNAVAILABLE) {
          setLocationError(
            "Your current location is unavailable. Please try again."
          );
        } else if (error.code === error.TIMEOUT) {
          setLocationError(
            "Getting your location took too long. Please try again."
          );
        } else {
          setLocationError(
            "Unable to access your location. Please try again."
          );
        }
      },

      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0
      }
    );
  };

  /* --------------------------------------------------
     HELPER: GET COORDINATES
  -------------------------------------------------- */

  const getCoordinates = (item) => {
    const latitude =
      item?.location?.latitude ??
      item?.latitude ??
      item?.coordinates?.latitude;

    const longitude =
      item?.location?.longitude ??
      item?.longitude ??
      item?.coordinates?.longitude;

    if (
      latitude === undefined ||
      longitude === undefined ||
      !Number.isFinite(Number(latitude)) ||
      !Number.isFinite(Number(longitude))
    ) {
      return null;
    }

    return [
      Number(latitude),
      Number(longitude)
    ];
  };

  /* --------------------------------------------------
     SAFETY RESOURCE CATEGORY ICON
  -------------------------------------------------- */

  const getResourceIcon = (category) => {
    switch (category) {
      case "hospital":
        return <Hospital size={19} />;

      case "police_station":
        return <Shield size={19} />;

      case "public_help_centre":
        return <Building2 size={19} />;

      default:
        return <HeartHandshake size={19} />;
    }
  };

  const formatCategory = (category) => {
    if (!category) return "Community Support";

    return category
      .replaceAll("_", " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase());
  };

  /* --------------------------------------------------
     SAFETY RESOURCES PAGE
  -------------------------------------------------- */

  return (
    <div className="min-h-screen bg-[#fffaf7] text-gray-800">

      {/* BRAND HEADER */}

      <nav className="sticky top-0 z-30 bg-white border-b border-pink-100 shadow-sm">

        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-3 flex items-center justify-between gap-4">

          <BrandHeader compact />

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

      <main className="max-w-6xl mx-auto px-4 sm:px-8 py-8 sm:py-12">

        {/* PAGE INTRODUCTION */}

        <section className="mb-9">

          <p className="text-xs sm:text-sm font-semibold tracking-widest text-[#a46a77]">
            YOUR SAFETY MATTERS
          </p>

          <h2 className="text-3xl sm:text-4xl font-bold text-[#5b0920] mt-2">
            Safety Resources
          </h2>

          <p className="text-gray-500 mt-3 max-w-2xl leading-7">
            Practical safety guidance and important emergency contacts,
            all in one place. Stay informed, stay prepared, and remember
            that asking for help is always okay.
          </p>

        </section>

        {/* --------------------------------------------------
            NEARBY SUPPORT TEAMS AND SAFE ZONES
        -------------------------------------------------- */}

        <section className="bg-white border border-pink-100 rounded-3xl shadow-sm p-5 sm:p-8 mb-8">

          <div className="flex items-center gap-3 mb-5">

            <div className="w-11 h-11 rounded-xl bg-[#fbeaf0] flex items-center justify-center text-[#91385d]">
              <MapPinned size={23} />
            </div>

            <div>

              <h3 className="text-xl font-bold text-[#5b0920]">
                Nearby Support and Safe Zones
              </h3>

              <p className="text-sm text-gray-500 mt-1">
                Find verified support volunteers and safety resources
                around your current location.
              </p>

            </div>

          </div>

          {/* LOCATION BUTTON */}

          <div className="bg-[#fffaf7] border border-[#f2e5e3] rounded-2xl p-5">

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">

              <div className="flex items-start gap-3">

                <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center text-[#91385d] shrink-0">
                  <LocateFixed size={21} />
                </div>

                <div>

                  <h4 className="font-bold text-[#5b0920]">
                    Find support near you
                  </h4>

                  <p className="text-sm text-gray-500 mt-1 leading-6">
                    Allow location access to discover nearby support
                    volunteers and verified safety resources.
                  </p>

                </div>

              </div>

              <button
                type="button"
                onClick={handleFindNearby}
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 bg-[#91385d] text-white px-5 py-3 rounded-xl font-semibold hover:bg-[#702746] transition disabled:opacity-60 disabled:cursor-not-allowed shrink-0"
              >

                {loading ? (
                  <>
                    <RefreshCw size={18} className="animate-spin" />
                    Finding...
                  </>
                ) : (
                  <>
                    <Navigation size={18} />
                    {hasSearched ? "Refresh Location" : "Find Nearby"}
                  </>
                )}

              </button>

            </div>

            {locationError && (
              <div className="mt-4 bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-sm leading-6">
                {locationError}
              </div>
            )}

            {dataError && (
              <div className="mt-4 bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-sm leading-6">
                {dataError}
              </div>
            )}

            {userLocation && (
              <p className="text-xs text-gray-500 mt-4">
                <MapPin size={13} className="inline mr-1" />
                Your current location has been retrieved.
              </p>
            )}

          </div>

          {/* MAP */}

          {userLocation && (
            <div className="mt-6">

              <div className="flex items-center justify-between flex-wrap gap-2 mb-3">

                <h4 className="font-bold text-[#5b0920]">
                  Nearby Locations Map
                </h4>

                <span className="text-xs text-gray-400">
                  Search radius: 10 km
                </span>

              </div>

              <div className="rounded-2xl overflow-hidden border border-pink-100">

                <MapContainer
                  center={[
                    userLocation.latitude,
                    userLocation.longitude
                  ]}
                  zoom={13}
                  scrollWheelZoom={true}
                  className="w-full h-[350px] sm:h-[430px] z-0"
                >

                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />

                  {/* USER LOCATION */}

                  <Marker
                    position={[
                      userLocation.latitude,
                      userLocation.longitude
                    ]}
                    icon={userIcon}
                  >

                    <Popup>
                      <strong>Your Current Location</strong>
                    </Popup>

                  </Marker>

                  {/* SEARCH RADIUS */}

                  <Circle
                    center={[
                      userLocation.latitude,
                      userLocation.longitude
                    ]}
                    radius={10000}
                    pathOptions={{
                      color: "#91385d",
                      fillColor: "#f9a8d4",
                      fillOpacity: 0.08
                    }}
                  />

                  {/* NEARBY RESPONDERS */}

                  {responders.map((responder) => {
                    const coordinates = getCoordinates(responder);

                    if (!coordinates) return null;

                    return (
                      <Marker
                        key={responder._id}
                        position={coordinates}
                        icon={responderIcon}
                      >

                        <Popup>

                          <div className="min-w-[150px]">

                            <strong>
                              {responder.fullName || "Verified Volunteer"}
                            </strong>

                            <p className="text-sm mt-1">
                              {responder.responderType || "Support Volunteer"}
                            </p>

                            {responder.organizationName && (
                              <p className="text-sm mt-1">
                                {responder.organizationName}
                              </p>
                            )}

                            {responder.distanceKm !== undefined && (
                              <p className="text-sm mt-1">
                                Distance: {Number(responder.distanceKm).toFixed(2)} km
                              </p>
                            )}

                          </div>

                        </Popup>

                      </Marker>
                    );
                  })}

                  {/* VERIFIED SAFETY RESOURCES */}

                  {resources.map((resource) => {
                    const coordinates = getCoordinates(resource);

                    if (!coordinates) return null;

                    return (
                      <Marker
                        key={resource._id}
                        position={coordinates}
                        icon={resourceIcon}
                      >

                        <Popup>

                          <div className="min-w-[160px]">

                            <strong>
                              {resource.name}
                            </strong>

                            <p className="text-sm mt-1">
                              {formatCategory(resource.category)}
                            </p>

                            {resource.address && (
                              <p className="text-sm mt-1">
                                {resource.address}
                              </p>
                            )}

                            {resource.distanceKm !== undefined && (
                              <p className="text-sm mt-1">
                                Distance: {Number(resource.distanceKm).toFixed(2)} km
                              </p>
                            )}

                            {resource.contactNumber && (
                              <a
                                href={`tel:${resource.contactNumber}`}
                                className="text-[#91385d] font-semibold text-sm mt-2 inline-block"
                              >
                                Call: {resource.contactNumber}
                              </a>
                            )}

                          </div>

                        </Popup>

                      </Marker>
                    );
                  })}

                </MapContainer>

              </div>

              {/* MAP LEGEND */}

              <div className="flex flex-wrap gap-4 mt-4 text-xs text-gray-600">

                <div className="flex items-center gap-2">

                  <span className="w-3 h-3 rounded-full bg-blue-600"></span>
                  Your Location

                </div>

                <div className="flex items-center gap-2">

                  <span className="w-3 h-3 rounded-full bg-[#91385d]"></span>
                  Support Volunteers

                </div>

                <div className="flex items-center gap-2">

                  <span className="w-3 h-3 rounded-full bg-green-700"></span>
                  Safety Resources

                </div>

              </div>

            </div>
          )}

          {/* NEARBY RESULTS */}

          {hasSearched && !loading && !dataError && (

            <div className="mt-8">

              <h4 className="text-lg font-bold text-[#5b0920] mb-4">
                Nearby Support Details
              </h4>

              {/* RESPONDERS */}

              <div className="mb-7">

                <div className="flex items-center gap-2 mb-4">

                  <div className="w-9 h-9 rounded-lg bg-[#fbeaf0] flex items-center justify-center text-[#91385d]">
                    <Users size={19} />
                  </div>

                  <h5 className="font-bold text-[#5b0920]">
                    Support Volunteers
                  </h5>

                  <span className="text-xs bg-[#fbeaf0] text-[#91385d] px-2.5 py-1 rounded-full font-semibold">
                    {responders.length}
                  </span>

                </div>

                {responders.length === 0 ? (

                  <div className="bg-[#fffaf7] border border-[#f2e5e3] rounded-xl p-4 text-sm text-gray-500">
                    No verified and currently available support volunteers
                    were found within the search radius.
                  </div>

                ) : (

                  <div className="grid sm:grid-cols-2 gap-4">

                    {responders.map((responder) => (

                      <div
                        key={responder._id}
                        className="border border-pink-100 rounded-xl p-4 bg-white"
                      >

                        <div className="flex items-start gap-3">

                          <div className="w-10 h-10 rounded-xl bg-[#fbeaf0] text-[#91385d] flex items-center justify-center shrink-0">
                            <HeartHandshake size={20} />
                          </div>

                          <div className="min-w-0">

                            <h6 className="font-bold text-[#5b0920]">
                              {responder.fullName || "Verified Volunteer"}
                            </h6>

                            <p className="text-sm text-gray-500 mt-1">
                              {responder.responderType || "Support Volunteer"}
                            </p>

                            {responder.organizationName && (
                              <p className="text-sm text-gray-500 mt-1">
                                {responder.organizationName}
                              </p>
                            )}

                            {responder.distanceKm !== undefined && (
                              <p className="text-xs text-[#91385d] font-semibold mt-2">
                                <MapPin size={13} className="inline mr-1" />
                                {Number(responder.distanceKm).toFixed(2)} km away
                              </p>
                            )}

                          </div>

                        </div>

                      </div>

                    ))}

                  </div>

                )}

              </div>

              {/* SAFE ZONES */}

              <div>

                <div className="flex items-center gap-2 mb-4">

                  <div className="w-9 h-9 rounded-lg bg-green-50 flex items-center justify-center text-green-700">
                    <ShieldCheck size={19} />
                  </div>

                  <h5 className="font-bold text-[#5b0920]">
                    Verified Safety Resources
                  </h5>

                  <span className="text-xs bg-green-50 text-green-700 px-2.5 py-1 rounded-full font-semibold">
                    {resources.length}
                  </span>

                </div>

                {resources.length === 0 ? (

                  <div className="bg-[#fffaf7] border border-[#f2e5e3] rounded-xl p-4 text-sm text-gray-500">
                    No verified safety resources were found within
                    the search radius.
                  </div>

                ) : (

                  <div className="grid sm:grid-cols-2 gap-4">

                    {resources.map((resource) => (

                      <div
                        key={resource._id}
                        className="border border-pink-100 rounded-xl p-4 bg-white"
                      >

                        <div className="flex items-start gap-3">

                          <div className="w-10 h-10 rounded-xl bg-green-50 text-green-700 flex items-center justify-center shrink-0">
                            {getResourceIcon(resource.category)}
                          </div>

                          <div className="min-w-0 flex-1">

                            <h6 className="font-bold text-[#5b0920]">
                              {resource.name}
                            </h6>

                            <p className="text-xs text-[#91385d] font-semibold mt-1">
                              {formatCategory(resource.category)}
                            </p>

                            {resource.address && (
                              <p className="text-sm text-gray-500 mt-2 leading-5">
                                <MapPin size={13} className="inline mr-1" />
                                {resource.address}
                              </p>
                            )}

                            {resource.operatingHours && (
                              <p className="text-sm text-gray-500 mt-2">
                                <Clock size={13} className="inline mr-1" />
                                {resource.operatingHours}
                              </p>
                            )}

                            {resource.distanceKm !== undefined && (
                              <p className="text-xs text-[#91385d] font-semibold mt-2">
                                {Number(resource.distanceKm).toFixed(2)} km away
                              </p>
                            )}

                            {resource.contactNumber && (
                              <a
                                href={`tel:${resource.contactNumber}`}
                                className="inline-flex items-center gap-2 mt-3 text-sm font-semibold text-[#91385d] hover:underline"
                              >
                                <Phone size={15} />
                                {resource.contactNumber}
                              </a>
                            )}

                          </div>

                        </div>

                      </div>

                    ))}

                  </div>

                )}

              </div>

              <p className="text-xs text-gray-400 mt-6 leading-5">
                Nearby listings depend on available location data and
                verified records. Their appearance does not guarantee
                immediate assistance or that a facility is currently open.
                In an emergency, contact 112 directly.
              </p>

            </div>

          )}

        </section>

        {/* --------------------------------------------------
            EMERGENCY HELPLINES
        -------------------------------------------------- */}

        <section className="bg-white border border-pink-100 rounded-3xl shadow-sm p-5 sm:p-8">

          <div className="flex items-center gap-3 mb-2">

            <div className="w-11 h-11 rounded-xl bg-[#fbeaf0] flex items-center justify-center text-[#91385d]">
              <Phone size={23} />
            </div>

            <div>

              <h3 className="text-xl font-bold text-[#5b0920]">
                Emergency Helplines
              </h3>

              <p className="text-sm text-gray-500">
                Important numbers to contact when you need assistance.
              </p>

            </div>

          </div>

          <div className="grid sm:grid-cols-2 gap-4 mt-6">

            {/* 112 */}

            <div className="border border-[#f2e5e3] bg-[#fffaf7] rounded-2xl p-5">

              <p className="text-sm font-semibold text-gray-500">
                Unified Emergency Number
              </p>

              <h4 className="text-3xl font-extrabold text-[#5b0920] mt-2">
                112
              </h4>

              <p className="text-sm text-gray-600 mt-2 leading-6">
                For urgent emergencies requiring police, fire or other
                emergency response assistance.
              </p>

              <a
                href="tel:112"
                className="inline-flex items-center justify-center gap-2 mt-5 w-full bg-[#91385d] text-white py-3 rounded-xl font-semibold hover:bg-[#702746] transition"
              >
                <Phone size={17} />
                Call 112
              </a>

            </div>

            {/* NCW */}

            <div className="border border-[#f2e5e3] bg-[#fffaf7] rounded-2xl p-5">

              <p className="text-sm font-semibold text-gray-500">
                National Commission for Women
              </p>

              <h4 className="text-3xl font-extrabold text-[#5b0920] mt-2">
                14490
              </h4>

              <p className="text-sm text-gray-600 mt-2 leading-6">
                NCW's 24×7 women’s helpline for assistance and support.
              </p>

              <a
                href="tel:14490"
                className="inline-flex items-center justify-center gap-2 mt-5 w-full border border-[#91385d] text-[#91385d] py-3 rounded-xl font-semibold hover:bg-pink-50 transition"
              >
                <Phone size={17} />
                Call 14490
              </a>

            </div>

          </div>

          <p className="text-xs text-gray-400 mt-5 leading-6">
            Helpline availability and services may vary. In an immediate
            emergency, try 112. GOVINDRAKSHA does not operate these
            government helplines.
          </p>

        </section>

        {/* --------------------------------------------------
            SAFETY GUIDELINES
        -------------------------------------------------- */}

        <section className="mt-8">

          <div className="mb-5">

            <h3 className="text-xl sm:text-2xl font-bold text-[#5b0920]">
              Everyday Safety Guidelines
            </h3>

            <p className="text-sm text-gray-500 mt-1">
              A few practical habits that can help you stay prepared.
            </p>

          </div>

          <div className="grid sm:grid-cols-2 gap-4">

            <SafetyCard
              icon={<MapPin size={23} />}
              title="While Travelling"
              tips={[
                "Plan your route before starting your journey.",
                "Share your trip details with someone you trust.",
                "Prefer familiar and well-lit routes whenever possible."
              ]}
            />

            <SafetyCard
              icon={<Car size={23} />}
              title="Using Public Transport"
              tips={[
                "Check the vehicle and route details before boarding.",
                "Stay aware of your surroundings.",
                "If you feel unsafe, move towards a populated area or seek help."
              ]}
            />

            <SafetyCard
              icon={<Eye size={23} />}
              title="Stay Aware"
              tips={[
                "Keep your phone accessible and sufficiently charged.",
                "Trust your instincts when a situation feels uncomfortable.",
                "Move to a safer, populated place if you feel threatened."
              ]}
            />

            <SafetyCard
              icon={<Users size={23} />}
              title="Stay Connected"
              tips={[
                "Keep trusted emergency contacts updated.",
                "Let someone you trust know about your plans.",
                "Reach out for help when you need it."
              ]}
            />

          </div>

        </section>

        {/* --------------------------------------------------
            GOVINDRAKSHA SUPPORT
        -------------------------------------------------- */}

        <section className="mt-8 bg-[#f8eee9] border border-[#f0e2df] rounded-3xl p-5 sm:p-8">

          <div className="flex flex-col sm:flex-row sm:items-center gap-5">

            <div className="w-14 h-14 shrink-0 rounded-2xl bg-white flex items-center justify-center text-[#91385d]">
              <HeartHandshake size={29} />
            </div>

            <div className="flex-1">

              <h3 className="text-lg font-bold text-[#5b0920]">
                Your Trusted Support Network
              </h3>

              <p className="text-sm text-gray-600 mt-2 leading-6">
                Keep your trusted people close. Add or update your
                emergency contacts so you can easily find their details
                when you need them.
              </p>

            </div>

            <Link
              to="/contacts"
              className="inline-flex items-center justify-center gap-2 bg-[#91385d] text-white px-6 py-3 rounded-xl font-semibold hover:bg-[#702746] transition"
            >
              <Users size={18} />
              Manage Contacts
            </Link>

          </div>

        </section>

        {/* --------------------------------------------------
            IMPORTANT REMINDER
        -------------------------------------------------- */}

        <section className="mt-7 flex items-start gap-3 px-1">

          <AlertTriangle
            size={20}
            className="text-[#a46a77] shrink-0 mt-1"
          />

          <p className="text-xs sm:text-sm text-gray-500 leading-6">
            These guidelines are general safety suggestions, not a
            guarantee of protection. If you are in immediate danger,
            move to a safer place if possible and contact emergency
            services directly.
          </p>

        </section>

        {/* FOOTER */}

        <footer className="text-center text-xs text-gray-400 mt-12 pb-4">
          © 2026 GOVINDRAKSHA. Every Draupadi deserves a Govind.
        </footer>

      </main>

    </div>
  );
}

/* --------------------------------------------------
   SAFETY GUIDELINE CARD
-------------------------------------------------- */

function SafetyCard({ icon, title, tips }) {
  return (
    <div className="bg-white border border-pink-100 rounded-2xl p-5 sm:p-6 shadow-sm">

      <div className="flex items-center gap-3 mb-4">

        <div className="w-11 h-11 rounded-xl bg-[#fbeaf0] flex items-center justify-center text-[#91385d] shrink-0">
          {icon}
        </div>

        <h4 className="font-bold text-[#5b0920]">
          {title}
        </h4>

      </div>

      <ul className="space-y-3">

        {tips.map((tip, index) => (

          <li
            key={index}
            className="flex items-start gap-2.5 text-sm text-gray-600 leading-6"
          >

            <ShieldCheck
              size={16}
              className="text-[#a46a77] shrink-0 mt-1"
            />

            <span>{tip}</span>

          </li>

        ))}

      </ul>

    </div>
  );
}

export default SafetyResources;