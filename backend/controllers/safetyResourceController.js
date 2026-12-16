
const mongoose = require("mongoose");
const SafetyResource = require("../models/SafetyResource");

const SEARCH_RADIUS_KM = 10;

const ALLOWED_CATEGORIES = [
  "hospital",
  "police_station",
  "public_help_centre",
  "community_support"
];

// ==========================================
// CALCULATE DISTANCE BETWEEN TWO LOCATIONS
// ==========================================

const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const toRadians = (degrees) => degrees * (Math.PI / 180);
  const earthRadius = 6371;

  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) ** 2;

  const c =
    2 *
    Math.atan2(
      Math.sqrt(a),
      Math.sqrt(1 - a)
    );

  return earthRadius * c;
};

// ==========================================
// VALIDATE RESOURCE DETAILS
// ==========================================

const validateResourceDetails = (data) => {
  const {
    name,
    category,
    address,
    latitude,
    longitude
  } = data;

  if (
    typeof name !== "string" ||
    !name.trim() ||
    typeof category !== "string" ||
    !category.trim() ||
    typeof address !== "string" ||
    !address.trim() ||
    latitude === undefined ||
    longitude === undefined
  ) {
    return "Name, category, address, latitude and longitude are required.";
  }

  if (!ALLOWED_CATEGORIES.includes(category)) {
    return "Invalid safety resource category.";
  }

  const parsedLatitude = Number(latitude);
  const parsedLongitude = Number(longitude);

  if (
    !Number.isFinite(parsedLatitude) ||
    !Number.isFinite(parsedLongitude) ||
    parsedLatitude < -90 ||
    parsedLatitude > 90 ||
    parsedLongitude < -180 ||
    parsedLongitude > 180
  ) {
    return "Valid latitude and longitude are required.";
  }

  return null;
};

// ==========================================
// WOMAN: GET NEARBY VERIFIED SAFETY RESOURCES
// ==========================================

const getNearbySafetyResources = async (req, res) => {
  try {
    if (req.user.role !== "woman") {
      return res.status(403).json({
        success: false,
        message: "Woman user access required."
      });
    }

    const latitude = Number(req.query.latitude);
    const longitude = Number(req.query.longitude);

    const radius = req.query.radius
      ? Number(req.query.radius)
      : SEARCH_RADIUS_KM;

    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid latitude and longitude are required."
      });
    }

    if (
      !Number.isFinite(radius) ||
      radius <= 0 ||
      radius > 50
    ) {
      return res.status(400).json({
        success: false,
        message: "Search radius must be between 1 and 50 km."
      });
    }

    const resources = await SafetyResource.find({
      isActive: true,
      isVerified: true
    }).select(
      "name category address location contactNumber operatingHours"
    );

    const nearbyResources = resources
      .map((resource) => {
        const distance = calculateDistance(
          latitude,
          longitude,
          resource.location.latitude,
          resource.location.longitude
        );

        return {
          _id: resource._id,
          name: resource.name,
          category: resource.category,
          address: resource.address,
          location: resource.location,
          contactNumber: resource.contactNumber,
          operatingHours: resource.operatingHours,
          distanceKm: Number(distance.toFixed(2))
        };
      })
      .filter((resource) => resource.distanceKm <= radius)
      .sort((a, b) => a.distanceKm - b.distanceKm);

    return res.status(200).json({
      success: true,
      count: nearbyResources.length,
      radiusKm: radius,
      resources: nearbyResources
    });

  } catch (error) {
    console.error("Nearby safety resources error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch nearby safety resources."
    });
  }
};

// ==========================================
// ADMIN: GET ALL SAFETY RESOURCES
// ==========================================

const getAllSafetyResources = async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Admin access required."
      });
    }

    const resources = await SafetyResource.find({})
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: resources.length,
      resources
    });

  } catch (error) {
    console.error("Get all safety resources error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch safety resources."
    });
  }
};

// ==========================================
// ADMIN: ADD A SAFETY RESOURCE
// ==========================================

const createSafetyResource = async (req, res) => {
  try {
    const validationError = validateResourceDetails(req.body);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError
      });
    }

    const {
      name,
      category,
      address,
      latitude,
      longitude,
      contactNumber,
      operatingHours
    } = req.body;

    const resource = await SafetyResource.create({
      name: name.trim(),
      category,
      address: address.trim(),

      location: {
        latitude: Number(latitude),
        longitude: Number(longitude)
      },

      contactNumber:
        typeof contactNumber === "string"
          ? contactNumber.trim()
          : "",

      operatingHours:
        typeof operatingHours === "string"
          ? operatingHours.trim()
          : "",

      isActive: true,

      // New resources must be verified by the admin.
      isVerified: false
    });

    return res.status(201).json({
      success: true,
      message: "Safety resource submitted for verification.",
      resource
    });

  } catch (error) {
    console.error("Create safety resource error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create safety resource."
    });
  }
};

// ==========================================
// ADMIN: EDIT SAFETY RESOURCE DETAILS
// ==========================================

const updateSafetyResource = async (req, res) => {
  try {
    const { resourceId } = req.params;

    if (!mongoose.isValidObjectId(resourceId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid safety resource ID."
      });
    }

    const resource = await SafetyResource.findById(resourceId);

    if (!resource) {
      return res.status(404).json({
        success: false,
        message: "Safety resource not found."
      });
    }

    const {
      name,
      category,
      address,
      latitude,
      longitude,
      contactNumber,
      operatingHours
    } = req.body;

    const updates = {};

    if (name !== undefined) {
      if (
        typeof name !== "string" ||
        !name.trim()
      ) {
        return res.status(400).json({
          success: false,
          message: "Resource name cannot be empty."
        });
      }

      updates.name = name.trim();
    }

    if (category !== undefined) {
      if (!ALLOWED_CATEGORIES.includes(category)) {
        return res.status(400).json({
          success: false,
          message: "Invalid safety resource category."
        });
      }

      updates.category = category;
    }

    if (address !== undefined) {
      if (
        typeof address !== "string" ||
        !address.trim()
      ) {
        return res.status(400).json({
          success: false,
          message: "Resource address cannot be empty."
        });
      }

      updates.address = address.trim();
    }

    if (latitude !== undefined) {
      const parsedLatitude = Number(latitude);

      if (
        !Number.isFinite(parsedLatitude) ||
        parsedLatitude < -90 ||
        parsedLatitude > 90
      ) {
        return res.status(400).json({
          success: false,
          message: "Valid latitude is required."
        });
      }

      updates["location.latitude"] = parsedLatitude;
    }

    if (longitude !== undefined) {
      const parsedLongitude = Number(longitude);

      if (
        !Number.isFinite(parsedLongitude) ||
        parsedLongitude < -180 ||
        parsedLongitude > 180
      ) {
        return res.status(400).json({
          success: false,
          message: "Valid longitude is required."
        });
      }

      updates["location.longitude"] = parsedLongitude;
    }

    if (contactNumber !== undefined) {
      if (typeof contactNumber !== "string") {
        return res.status(400).json({
          success: false,
          message: "Contact number must be text."
        });
      }

      updates.contactNumber = contactNumber.trim();
    }

    if (operatingHours !== undefined) {
      if (typeof operatingHours !== "string") {
        return res.status(400).json({
          success: false,
          message: "Operating hours must be text."
        });
      }

      updates.operatingHours = operatingHours.trim();
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No resource details were provided for updating."
      });
    }

    const updatedResource = await SafetyResource.findByIdAndUpdate(
      resourceId,
      {
        $set: updates
      },
      {
        new: true,
        runValidators: true
      }
    );

    return res.status(200).json({
      success: true,
      message: "Safety resource details updated successfully.",
      resource: updatedResource
    });

  } catch (error) {
    console.error("Update safety resource error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update safety resource."
    });
  }
};

// ==========================================
// ADMIN: VERIFY OR ACTIVATE/DEACTIVATE RESOURCE
// ==========================================

const updateSafetyResourceStatus = async (req, res) => {
  try {
    const { resourceId } = req.params;
    const { isVerified, isActive } = req.body;

    if (!mongoose.isValidObjectId(resourceId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid safety resource ID."
      });
    }

    const updates = {};

    if (typeof isVerified === "boolean") {
      updates.isVerified = isVerified;
    }

    if (typeof isActive === "boolean") {
      updates.isActive = isActive;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "Provide isVerified or isActive."
      });
    }

    const resource = await SafetyResource.findByIdAndUpdate(
      resourceId,
      {
        $set: updates
      },
      {
        new: true,
        runValidators: true
      }
    );

    if (!resource) {
      return res.status(404).json({
        success: false,
        message: "Safety resource not found."
      });
    }

    return res.status(200).json({
      success: true,
      message: "Safety resource status updated.",
      resource
    });

  } catch (error) {
    console.error("Update safety resource status error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update safety resource status."
    });
  }
};

// ==========================================
// EXPORT CONTROLLER FUNCTIONS
// ==========================================

module.exports = {
  getNearbySafetyResources,
  getAllSafetyResources,
  createSafetyResource,
  updateSafetyResource,
  updateSafetyResourceStatus
};
