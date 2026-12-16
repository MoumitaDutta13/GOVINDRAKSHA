const express = require("express");
const cors = require("cors");
require("dotenv").config();

const connectDB = require("./config/db");

const app = express();

// Allowed frontend origins
const allowedOrigins = [
  "http://localhost:5173",
  "https://localhost:5173",
  "http://localhost:5174",
  "https://localhost:5174",
  ...(process.env.CORS_ORIGINS || "")
    .split(",")
    .map((origin) => origin.trim().replace(/\/$/, ""))
    .filter(Boolean)
];

// Middleware
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests without an Origin header (e.g. server-to-server)
      if (!origin) {
        return callback(null, true);
      }

      const normalizedOrigin = origin.replace(/\/$/, "");

      if (allowedOrigins.includes(normalizedOrigin)) {
        return callback(null, true);
      }

      return callback(new Error("Not allowed by CORS"));
    }
  })
);

// A small increase permits the optional <=1 MB volunteer profile photo data URL.
app.use(express.json({ limit: "2mb" }));

// Authentication Routes
const authRoutes = require("./routes/authRoutes");
app.use("/api/auth", authRoutes);

// Admin Routes
const adminRoutes = require("./routes/adminRoutes");
app.use("/api/admin", adminRoutes);

// Emergency Contacts Routes
const contactRoutes = require("./routes/contactRoutes");
app.use("/api/contacts", contactRoutes);

// Location Sharing Routes
const locationRoutes = require("./routes/locationRoutes");
app.use("/api/location", locationRoutes);

// Trusted Contact Location Access Routes
const locationShareRoutes = require("./routes/locationShareRoutes");
app.use("/api/location-share", locationShareRoutes);

// Emergency Coordination Routes
const emergencyRoutes = require("./routes/emergencyRoutes");
app.use("/api/emergency", emergencyRoutes);

// Volunteer Responder Routes
const responderRoutes = require("./routes/responderRoutes");
app.use("/api/responder", responderRoutes);

// Safety Resource Routes
const safetyResourceRoutes = require("./routes/safetyResourceRoutes");
app.use("/api/safety-resources", safetyResourceRoutes);

// Incident Assignment Routes
const assignmentRoutes = require("./routes/assignmentRoutes");
app.use("/api/assignments", assignmentRoutes);

// Home Route
app.get("/", (req, res) => {
  res.send("GOVINDRAKSHA Backend is Running!");
});

// Health Check Route
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "GOVINDRAKSHA API is working successfully!"
  });
});

// CORS and request-size error handler
app.use((err, req, res, next) => {
  if (err.message === "Not allowed by CORS") {
    return res.status(403).json({
      success: false,
      message: "This origin is not allowed to access the GOVINDRAKSHA API."
    });
  }

  if (err.type === "entity.too.large") {
    return res.status(413).json({
      success: false,
      message: "The request is too large. Please use a smaller profile photo."
    });
  }

  console.error("Server error:", err.message);

  res.status(500).json({
    success: false,
    message: "An internal server error occurred."
  });
});

// Start Server
const startServer = async () => {
  try {
    await connectDB();

    const PORT = process.env.PORT || 5000;

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`GOVINDRAKSHA server running on port ${PORT}`);
    });

  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();