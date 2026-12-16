
const Contact = require("../models/Contact");
const LocationShareGrant = require("../models/LocationShareGrant");

const MAX_CONTACTS = 20;

// Get all contacts belonging to the logged-in user
const getContacts = async (req, res) => {
  try {
    const contacts = await Contact.find({
      user: req.user.id
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: contacts.length,
      contacts
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Unable to fetch emergency contacts."
    });
  }
};


// Add a new emergency contact
const addContact = async (req, res) => {
  try {
    const { name, phoneNumber, relationship } = req.body;

    if (!name || !phoneNumber) {
      return res.status(400).json({
        success: false,
        message: "Name and phone number are required."
      });
    }

    const cleanName = name.trim();
    const cleanPhone = phoneNumber.trim();

    // Basic international phone number validation
    if (!/^\+?[0-9\s()-]{7,20}$/.test(cleanPhone)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid phone number."
      });
    }

    if (cleanName.length > 80) {
      return res.status(400).json({
        success: false,
        message: "Name cannot exceed 80 characters."
      });
    }

    const contactCount = await Contact.countDocuments({
      user: req.user.id
    });

    if (contactCount >= MAX_CONTACTS) {
      return res.status(400).json({
        success: false,
        message: `You can add a maximum of ${MAX_CONTACTS} emergency contacts.`
      });
    }

    const existingContact = await Contact.findOne({
      user: req.user.id,
      phoneNumber: cleanPhone
    });

    if (existingContact) {
      return res.status(409).json({
        success: false,
        message: "This phone number is already in your contacts."
      });
    }

    const contact = await Contact.create({
      user: req.user.id,
      name: cleanName,
      phoneNumber: cleanPhone,
      relationship: relationship?.trim() || "Other"
    });

    return res.status(201).json({
      success: true,
      message: "Emergency contact added successfully.",
      contact
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This phone number is already saved."
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to add emergency contact."
    });
  }
};


// Update an existing contact
const updateContact = async (req, res) => {
  try {
    const { name, phoneNumber, relationship } = req.body;

    const contact = await Contact.findOne({
      _id: req.params.id,
      user: req.user.id
    });

    if (!contact) {
      return res.status(404).json({
        success: false,
        message: "Emergency contact not found."
      });
    }

    if (name !== undefined) {
      if (!name.trim() || name.trim().length > 80) {
        return res.status(400).json({
          success: false,
          message: "Please enter a valid name."
        });
      }

      contact.name = name.trim();
    }

    if (phoneNumber !== undefined) {
      const cleanPhone = phoneNumber.trim();

      if (!/^\+?[0-9\s()-]{7,20}$/.test(cleanPhone)) {
        return res.status(400).json({
          success: false,
          message: "Please enter a valid phone number."
        });
      }

      const duplicate = await Contact.findOne({
        user: req.user.id,
        phoneNumber: cleanPhone,
        _id: { $ne: contact._id }
      });

      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: "This phone number is already saved."
        });
      }

      contact.phoneNumber = cleanPhone;
    }

    if (relationship !== undefined) {
      contact.relationship = relationship.trim() || "Other";
    }

    await contact.save();

    return res.status(200).json({
      success: true,
      message: "Contact updated successfully.",
      contact
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Unable to update contact."
    });
  }
};


// Delete an existing contact
const deleteContact = async (req, res) => {
  try {
    // Find the contact belonging to the logged-in user.
    const contact = await Contact.findOne({
      _id: req.params.id,
      user: req.user.id
    });

    if (!contact) {
      return res.status(404).json({
        success: false,
        message: "Emergency contact not found."
      });
    }

    // Revoke all active location-sharing grants associated
    // with this contact before deleting the contact.
    await LocationShareGrant.updateMany(
      {
        contact: contact._id,
        owner: req.user.id,
        revokedAt: null
      },
      {
        $set: {
          revokedAt: new Date()
        }
      }
    );

    // Delete the contact after revoking its access grants.
    await Contact.deleteOne({
      _id: contact._id,
      user: req.user.id
    });

    return res.status(200).json({
      success: true,
      message: "Emergency contact deleted successfully."
    });

  } catch (error) {
    console.error("Delete emergency contact error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete contact."
    });
  }
};


module.exports = {
  getContacts,
  addContact,
  updateContact,
  deleteContact
};
