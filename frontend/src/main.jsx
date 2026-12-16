import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import {
  BrowserRouter,
  Routes,
  Route
} from "react-router-dom";

import App from "./App.jsx";
import Register from "./pages/Register.jsx";
import Login from "./pages/Login.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import AdminDashboard from "./pages/AdminDashboard.jsx";
import VolunteerDashboard from "./pages/VolunteerDashboard.jsx";
import VolunteerProfile from "./pages/VolunteerProfile.jsx";

import Contacts from "./pages/Contacts.jsx";
import Profile from "./pages/Profile.jsx";
import SafetyResources from "./pages/SafetyResources.jsx";
import LocationSharing from "./pages/LocationSharing.jsx";
import SharedLocation from "./pages/SharedLocation.jsx";
import EmergencyHistory from "./pages/EmergencyHistory.jsx";

import "./index.css";
import "./App.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<App />} />
        <Route path="/register" element={<Register />} />
        <Route path="/login" element={<Login />} />

        {/* Woman User Dashboard */}
        <Route path="/dashboard" element={<Dashboard />} />

        {/* Admin Dashboard */}
        <Route path="/admin" element={<AdminDashboard />} />

        {/* Volunteer Dashboard and separate volunteer profile */}
        <Route path="/volunteer" element={<VolunteerDashboard />} />
        <Route path="/volunteer/profile" element={<VolunteerProfile />} />

        {/* Other Pages */}
        <Route path="/contacts" element={<Contacts />} />
        {/* Women's profile route remains unchanged. */}
        <Route path="/profile" element={<Profile />} />
        <Route path="/safety-resources" element={<SafetyResources />} />
        <Route path="/location-sharing" element={<LocationSharing />} />
        <Route path="/emergency-history" element={<EmergencyHistory />} />

        {/* Trusted Contact Shared Location */}
        <Route
          path="/shared-location/:token"
          element={<SharedLocation />}
        />
      </Routes>
    </BrowserRouter>
  </StrictMode>
);