
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

import {
  MapPin,
  ShieldCheck,
  Clock,
  AlertCircle,
  RefreshCw,
  Navigation,
  CheckCircle
} from "lucide-react";

import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Circle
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

function SharedLocation() {
  const { token } = useParams();

  const [locationData, setLocationData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastChecked, setLastChecked] = useState(null);

  const fetchSharedLocation = async () => {
    try {
      const response = await fetch(
        `/api/location-share/view/${encodeURIComponent(token)}`,
        {
          method: "GET",
          headers: {
            Accept: "application/json"
          },
          cache: "no-store"
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message ||
          "This location-sharing link is invalid, expired, or no longer active."
        );
      }

      // Support the backend response and its possible data wrappers.
      const data =
        result.share ||
        result.data ||
        result;

      const session =
        data.session ||
        data.locationSession ||
        {};

      const location =
        data.location ||
        session.location ||
        data.currentLocation ||
        data;

      const normalizedData = {
        name:
          data.name ||
          data.userName ||
          data.fullName ||
          data.contactName ||
          location.userName ||
          "Shared User",

        latitude: Number(location.latitude),
        longitude: Number(location.longitude),

        accuracy:
          location.accuracy ?? null,

        lastUpdated:
          data.lastUpdated ||
          location.lastUpdated ||
          session.lastUpdated ||
          null,

        expiresAt:
          data.expiresAt ||
          data.expiry ||
          null,

        startedAt:
          data.startedAt ||
          session.startedAt ||
          null
      };

      if (
        !Number.isFinite(normalizedData.latitude) ||
        !Number.isFinite(normalizedData.longitude)
      ) {
        throw new Error("Location coordinates are not available.");
      }

      setLocationData(normalizedData);
      setError("");
      setLastChecked(new Date());

    } catch (err) {
      setError(err.message);
      setLocationData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!token) {
      setError("The shared location link is incomplete.");
      setLoading(false);
      return;
    }

    fetchSharedLocation();

    // Refresh location every 5 seconds
    const interval = setInterval(() => {
      fetchSharedLocation();
    }, 5000);

    return () => clearInterval(interval);
  }, [token]);

  const formatDate = (date) => {
    if (!date) return "Not available";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Not available";
    }

    return parsedDate.toLocaleString();
  };

  const openGoogleMaps = () => {
    if (!locationData) return;

    const url =
      `https://www.google.com/maps?q=${locationData.latitude},${locationData.longitude}`;

    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="min-h-screen bg-[#fffaf7] text-gray-800">

      {/* HEADER */}
      <nav className="bg-white border-b border-pink-100 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-3">
          <BrandHeader />
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-4 sm:px-8 py-6 sm:py-10">

        {/* PAGE HEADING */}
        <section className="mb-6 sm:mb-8">

          <p className="text-xs font-semibold tracking-widest text-[#a46a77]">
            SECURE LOCATION SHARING
          </p>

          <h2 className="text-2xl sm:text-4xl font-bold text-[#5b0920] mt-2">
            Shared Live Location
          </h2>

          <p className="text-sm sm:text-base text-gray-500 mt-2 max-w-2xl leading-6">
            This page allows an authorized trusted contact to view
            the shared location and its latest available update.
          </p>

        </section>

        {/* LOADING */}
        {loading && (
          <div className="bg-white border border-pink-100 rounded-2xl p-8 text-center shadow-sm">

            <RefreshCw
              size={30}
              className="animate-spin text-[#91385d] mx-auto"
            />

            <p className="font-semibold text-[#5b0920] mt-4">
              Loading shared location...
            </p>

            <p className="text-sm text-gray-500 mt-2">
              Please wait while we securely retrieve the location.
            </p>

          </div>
        )}

        {/* ERROR */}
        {!loading && error && (
          <div className="bg-white border border-red-200 rounded-2xl p-6 sm:p-8 text-center shadow-sm">

            <div className="w-14 h-14 bg-red-50 rounded-full flex items-center justify-center mx-auto">
              <AlertCircle size={28} className="text-red-600" />
            </div>

            <h3 className="text-lg font-bold text-red-800 mt-4">
              Location Unavailable
            </h3>

            <p className="text-sm text-gray-600 mt-2 max-w-lg mx-auto leading-6">
              {error}
            </p>

            <p className="text-xs text-gray-400 mt-4">
              The link may have expired, been revoked, or the location
              session may have ended.
            </p>

          </div>
        )}

        {/* LOCATION CONTENT */}
        {!loading && !error && locationData && (
          <>

            {/* USER INFORMATION */}
            <section className="bg-white border border-pink-100 rounded-2xl sm:rounded-3xl shadow-sm p-5 sm:p-7">

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">

                <div className="flex items-center gap-3">

                  <div className="w-12 h-12 rounded-xl bg-[#fbeaf0] flex items-center justify-center text-[#91385d] shrink-0">
                    <MapPin size={25} />
                  </div>

                  <div>
                    <p className="text-xs text-gray-500">
                      LOCATION SHARED BY
                    </p>

                    <h3 className="text-lg sm:text-xl font-bold text-[#5b0920] mt-1">
                      {locationData.name}
                    </h3>
                  </div>

                </div>

                <span className="inline-flex items-center gap-2 bg-green-50 text-green-700 px-4 py-2 rounded-full text-xs font-semibold w-fit">
                  <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                  Location Link Active
                </span>

              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">

                <LocationDetail
                  label="Latitude"
                  value={locationData.latitude.toFixed(6)}
                />

                <LocationDetail
                  label="Longitude"
                  value={locationData.longitude.toFixed(6)}
                />

                <LocationDetail
                  label="Location Accuracy"
                  value={
                    locationData.accuracy !== null
                      ? `Approximately ${Math.round(locationData.accuracy)} metres`
                      : "Not available"
                  }
                />

                <LocationDetail
                  label="Last Location Update"
                  value={formatDate(locationData.lastUpdated)}
                />

              </div>

            </section>

            {/* MAP */}
            <section className="mt-6 bg-white border border-pink-100 rounded-2xl sm:rounded-3xl shadow-sm p-4 sm:p-6">

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">

                <div>
                  <h3 className="text-lg font-bold text-[#5b0920]">
                    Live Location Map
                  </h3>

                  <p className="text-sm text-gray-500 mt-1">
                    The map refreshes automatically every 5 seconds.
                  </p>
                </div>

                <button
                  onClick={fetchSharedLocation}
                  className="inline-flex items-center justify-center gap-2 bg-[#fbeaf0] text-[#91385d] px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-pink-100"
                >
                  <RefreshCw size={16} />
                  Refresh Location
                </button>

              </div>

              <div className="h-[300px] sm:h-[450px] rounded-xl overflow-hidden">

                <MapContainer
                  key={`${locationData.latitude}-${locationData.longitude}`}
                  center={[
                    locationData.latitude,
                    locationData.longitude
                  ]}
                  zoom={16}
                  scrollWheelZoom={true}
                  className="h-full w-full"
                >

                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />

                  <Marker
                    position={[
                      locationData.latitude,
                      locationData.longitude
                    ]}
                  >
                    <Popup>
                      {locationData.name}'s shared location
                    </Popup>
                  </Marker>

                  {locationData.accuracy && (
                    <Circle
                      center={[
                        locationData.latitude,
                        locationData.longitude
                      ]}
                      radius={locationData.accuracy}
                      pathOptions={{
                        color: "#91385d",
                        fillColor: "#d98ba8",
                        fillOpacity: 0.15
                      }}
                    />
                  )}

                </MapContainer>

              </div>

              <button
                onClick={openGoogleMaps}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 mt-5 bg-[#5b0920] text-white px-5 py-3 rounded-xl text-sm font-semibold hover:bg-[#76132f] transition"
              >
                <Navigation size={17} />
                Open Location in Google Maps
              </button>

            </section>

            {/* SHARING INFORMATION */}
            <section className="mt-6 bg-[#f8eee9] rounded-2xl sm:rounded-3xl p-5 sm:p-7">

              <div className="flex items-start gap-3">

                <ShieldCheck
                  size={25}
                  className="text-[#91385d] shrink-0 mt-1"
                />

                <div>
                  <h3 className="font-bold text-[#5b0920]">
                    Secure Location Access
                  </h3>

                  <p className="text-sm text-gray-600 mt-2 leading-6">
                    This location is available through a secure,
                    time-limited sharing link. Do not forward this
                    link to unauthorized people.
                  </p>
                </div>

              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-5">

                <div className="bg-white rounded-xl p-4">
                  <div className="flex items-center gap-2 text-gray-500">
                    <Clock size={16} />
                    <p className="text-xs font-medium">
                      LINK EXPIRY
                    </p>
                  </div>

                  <p className="text-sm font-bold text-[#5b0920] mt-2">
                    {formatDate(locationData.expiresAt)}
                  </p>
                </div>

                <div className="bg-white rounded-xl p-4">
                  <div className="flex items-center gap-2 text-gray-500">
                    <CheckCircle size={16} />
                    <p className="text-xs font-medium">
                      LAST PAGE REFRESH
                    </p>
                  </div>

                  <p className="text-sm font-bold text-[#5b0920] mt-2">
                    {formatDate(lastChecked)}
                  </p>
                </div>

              </div>

            </section>

          </>
        )}

        {/* FOOTER */}
        <footer className="text-center text-xs text-gray-400 mt-8 pb-4">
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

export default SharedLocation;
