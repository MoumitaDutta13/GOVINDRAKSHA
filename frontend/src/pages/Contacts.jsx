
import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";

import {
  ArrowLeft,
  Users,
  UserPlus,
  Phone,
  Pencil,
  Trash2,
  X,
  Save,
  ShieldCheck,
  AlertCircle,
  LoaderCircle,
  Search,
  Contact,
  Check,
  Smartphone,
  Plus
} from "lucide-react";

import BrandHeader from "../components/BrandHeader";

const API_URL = "/api/contacts";
const MAX_CONTACTS = 20;

const emptyForm = {
  name: "",
  phoneNumber: "",
  relationship: "Family"
};

function Contacts() {
  const [contacts, setContacts] = useState([]);
  const [selectedContacts, setSelectedContacts] = useState([]);
  const [formData, setFormData] = useState(emptyForm);

  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pickerLoading, setPickerLoading] = useState(false);
  const [showManualForm, setShowManualForm] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const getConfig = () => ({
    headers: {
      Authorization: `Bearer ${localStorage.getItem("token")}`
    }
  });

  // Fetch saved contacts from MongoDB
  const loadContacts = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await axios.get(API_URL, getConfig());

      setContacts(response.data.contacts || []);

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load your emergency contacts."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadContacts();
  }, []);

  // Open the phone's native contact picker
  const openPhoneContacts = async () => {
    setError("");
    setMessage("");

    if (
      !("contacts" in navigator) ||
      typeof navigator.contacts?.select !== "function"
    ) {
      setError(
        "Your browser does not support the phone contact picker. Please use Add Manually or try a supported browser over HTTPS."
      );
      return;
    }

    try {
      setPickerLoading(true);

      const results = await navigator.contacts.select(
        ["name", "tel"],
        { multiple: true }
      );

      const imported = [];

      results.forEach((person) => {
        const name = Array.isArray(person.name)
          ? person.name[0]
          : person.name;

        const phoneNumbers = Array.isArray(person.tel)
          ? person.tel
          : [];

        phoneNumbers.forEach((phoneNumber) => {
          if (!name || !phoneNumber) return;

          const cleanPhone = phoneNumber.trim();

          const alreadySaved = contacts.some(
            (contact) =>
              contact.phoneNumber.replace(/\s/g, "") ===
              cleanPhone.replace(/\s/g, "")
          );

          const alreadySelected = imported.some(
            (contact) =>
              contact.phoneNumber.replace(/\s/g, "") ===
              cleanPhone.replace(/\s/g, "")
          );

          if (!alreadySaved && !alreadySelected) {
            imported.push({
              name: name.trim(),
              phoneNumber: cleanPhone,
              relationship: "Other"
            });
          }
        });
      });

      if (imported.length === 0) {
        setMessage(
          "No new phone numbers were selected. You can choose different contacts or add one manually."
        );
      } else {
        setSelectedContacts((previous) => {
          const combined = [...previous];

          imported.forEach((contact) => {
            const exists = combined.some(
              (item) =>
                item.phoneNumber.replace(/\s/g, "") ===
                contact.phoneNumber.replace(/\s/g, "")
            );

            if (!exists) combined.push(contact);
          });

          return combined;
        });

        setMessage(
          `${imported.length} contact selection(s) imported. Review them before saving.`
        );
      }

    } catch (err) {
      if (err.name !== "AbortError") {
        setError(
          "Unable to open your phone contacts. You can add contacts manually."
        );
      }
    } finally {
      setPickerLoading(false);
    }
  };

  // Remove a contact from the temporary selection
  const removeSelectedContact = (phoneNumber) => {
    setSelectedContacts((previous) =>
      previous.filter(
        (contact) => contact.phoneNumber !== phoneNumber
      )
    );
  };

  // Save selected phone contacts to the backend
  const saveSelectedContacts = async () => {
    if (selectedContacts.length === 0) return;

    const remainingSlots = MAX_CONTACTS - contacts.length;

    if (selectedContacts.length > remainingSlots) {
      setError(
        `You can add only ${remainingSlots} more contact(s).`
      );
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    let addedCount = 0;
    let failedCount = 0;

    for (const contact of selectedContacts) {
      try {
        await axios.post(
          API_URL,
          contact,
          getConfig()
        );

        addedCount++;
      } catch (err) {
        failedCount++;
      }
    }

    await loadContacts();

    setSelectedContacts([]);
    setSearch("");

    if (failedCount === 0) {
      setMessage(
        `${addedCount} emergency contact(s) saved successfully!`
      );
    } else {
      setMessage(
        `${addedCount} contact(s) saved. ${failedCount} could not be saved, possibly because they already exist.`
      );
    }

    setSaving(false);
  };

  // Manual form
  const handleChange = (event) => {
    setFormData({
      ...formData,
      [event.target.name]: event.target.value
    });
  };

  const resetForm = () => {
    setFormData(emptyForm);
    setEditingId(null);
    setShowManualForm(false);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setMessage("");
    setSaving(true);

    try {
      if (editingId) {
        const response = await axios.put(
          `${API_URL}/${editingId}`,
          formData,
          getConfig()
        );

        setMessage(response.data.message);

      } else {
        const response = await axios.post(
          API_URL,
          formData,
          getConfig()
        );

        setMessage(response.data.message);
      }

      resetForm();
      await loadContacts();

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to save this contact."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (contact) => {
    setFormData({
      name: contact.name,
      phoneNumber: contact.phoneNumber,
      relationship: contact.relationship || "Other"
    });

    setEditingId(contact._id);
    setShowManualForm(true);
    setError("");
    setMessage("");

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to remove this emergency contact?"
    );

    if (!confirmed) return;

    setError("");
    setMessage("");

    try {
      const response = await axios.delete(
        `${API_URL}/${id}`,
        getConfig()
      );

      setMessage(response.data.message);

      if (editingId === id) resetForm();

      await loadContacts();

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to delete this contact."
      );
    }
  };

  // Search saved contacts by name or number
  const filteredContacts = useMemo(() => {
    const query = search.toLowerCase().trim();

    if (!query) return contacts;

    return contacts.filter((contact) =>
      contact.name.toLowerCase().includes(query) ||
      contact.phoneNumber.toLowerCase().includes(query)
    );
  }, [contacts, search]);

  return (
    <div className="min-h-screen bg-[#fffaf7] text-gray-800">

      {/* BRAND HEADER */}
      <header className="sticky top-0 z-30 bg-white border-b border-[#f0e2df] shadow-sm px-4 sm:px-6 py-3">
        <div className="max-w-7xl mx-auto flex items-center gap-4">

          <Link
            to="/dashboard"
            aria-label="Back to dashboard"
            className="w-10 h-10 shrink-0 rounded-full bg-[#fff1f3] flex items-center justify-center text-[#91385d]"
          >
            <ArrowLeft size={20} />
          </Link>

          <BrandHeader compact />

        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-6">

        {/* Intro */}
        <section className="mb-6">
          <h2 className="text-2xl font-bold text-[#5b0920]">
            Choose your people
          </h2>

          <p className="text-sm text-gray-500 mt-2 leading-6">
            Select the people you trust to receive your emergency alerts.
          </p>
        </section>

        {/* Contact Count */}
        <section className="bg-[#5b0920] text-white rounded-2xl p-5 mb-6 flex items-center justify-between">

          <div>
            <p className="text-sm text-pink-100">
              Saved emergency contacts
            </p>

            <p className="text-3xl font-bold mt-1">
              {contacts.length}
              <span className="text-base font-normal text-pink-100">
                {" "}/ {MAX_CONTACTS}
              </span>
            </p>
          </div>

          <ShieldCheck size={32} className="text-[#e9bd62]" />

        </section>

        {/* Phone Contact Picker */}
        <section className="bg-white rounded-2xl border border-[#f0e2df] shadow-sm p-5 mb-5">

          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-xl bg-[#fbeaf0] flex items-center justify-center">
              <Smartphone size={25} className="text-[#91385d]" />
            </div>

            <div>
              <h3 className="font-bold text-[#5b0920]">
                Import Phone Contacts
              </h3>

              <p className="text-xs text-gray-500 mt-1">
                Select people directly from your phonebook.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openPhoneContacts}
            disabled={pickerLoading || contacts.length >= MAX_CONTACTS}
            className="w-full min-h-14 bg-[#91385d] text-white rounded-xl font-semibold flex items-center justify-center gap-2 hover:bg-[#702746] disabled:opacity-50 transition"
          >
            {pickerLoading ? (
              <LoaderCircle size={20} className="animate-spin" />
            ) : (
              <Contact size={20} />
            )}

            {pickerLoading
              ? "Opening Phone Contacts..."
              : "Choose from Phone Contacts"}
          </button>

          <p className="text-xs text-gray-400 text-center mt-3">
            Only contacts you select are shared with GOVINDRAKSHA.
          </p>

        </section>

        {/* Selected Contacts */}
        {selectedContacts.length > 0 && (
          <section className="bg-white rounded-2xl border-2 border-[#d9b3c0] p-5 mb-6">

            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-[#5b0920]">
                Selected Contacts
              </h3>

              <span className="text-xs bg-[#fbeaf0] text-[#91385d] px-3 py-1 rounded-full">
                {selectedContacts.length} selected
              </span>
            </div>

            {/* Search selected contacts */}
            <div className="relative mb-4">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search selected contacts..."
                className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl outline-none focus:border-[#91385d]"
              />
            </div>

            <div className="space-y-3">

              {selectedContacts
                .filter((contact) => {
                  const query = search.toLowerCase().trim();

                  return (
                    contact.name.toLowerCase().includes(query) ||
                    contact.phoneNumber.toLowerCase().includes(query)
                  );
                })
                .map((contact, index) => (
                  <div
                    key={`${contact.phoneNumber}-${index}`}
                    className="flex items-center gap-3"
                  >
                    <div className="w-10 h-10 shrink-0 rounded-full bg-[#fbeaf0] flex items-center justify-center text-[#91385d] font-bold">
                      {contact.name.charAt(0).toUpperCase()}
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm truncate">
                        {contact.name}
                      </p>

                      <p className="text-xs text-gray-500 truncate">
                        {contact.phoneNumber}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        removeSelectedContact(contact.phoneNumber)
                      }
                      aria-label={`Remove ${contact.name}`}
                      className="w-10 h-10 rounded-xl text-red-500 flex items-center justify-center hover:bg-red-50"
                    >
                      <X size={19} />
                    </button>

                  </div>
                ))}

            </div>

            <button
              type="button"
              onClick={saveSelectedContacts}
              disabled={saving}
              className="w-full min-h-12 mt-5 rounded-xl bg-[#5b0920] text-white font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {saving ? (
                <LoaderCircle size={19} className="animate-spin" />
              ) : (
                <Check size={19} />
              )}

              Save Emergency Contacts
            </button>

          </section>
        )}

        {/* Manual Add */}
        <section className="mb-7">

          {!showManualForm ? (
            <button
              type="button"
              onClick={() => {
                setShowManualForm(true);
                setEditingId(null);
                setFormData(emptyForm);
              }}
              className="w-full min-h-12 border-2 border-dashed border-[#d9b8c3] rounded-xl text-[#91385d] font-semibold flex items-center justify-center gap-2"
            >
              <Plus size={20} />
              Add Contact Manually
            </button>
          ) : (
            <div className="bg-white rounded-2xl border border-[#f0e2df] p-5">

              <div className="flex justify-between items-center mb-5">
                <h3 className="font-bold text-[#5b0920]">
                  {editingId ? "Edit Contact" : "Add Contact Manually"}
                </h3>

                <button
                  type="button"
                  onClick={resetForm}
                  aria-label="Close form"
                  className="text-gray-500"
                >
                  <X size={21} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Contact Name
                  </label>

                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Enter full name"
                    maxLength={80}
                    required
                    className="w-full border border-gray-200 rounded-xl px-4 py-3 outline-none focus:border-[#91385d]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Phone Number
                  </label>

                  <input
                    type="tel"
                    name="phoneNumber"
                    value={formData.phoneNumber}
                    onChange={handleChange}
                    placeholder="Enter phone number"
                    maxLength={20}
                    required
                    className="w-full border border-gray-200 rounded-xl px-4 py-3 outline-none focus:border-[#91385d]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Relationship
                  </label>

                  <select
                    name="relationship"
                    value={formData.relationship}
                    onChange={handleChange}
                    className="w-full border border-gray-200 rounded-xl px-4 py-3 bg-white outline-none focus:border-[#91385d]"
                  >
                    <option>Family</option>
                    <option>Friend</option>
                    <option>Parent</option>
                    <option>Sibling</option>
                    <option>Partner</option>
                    <option>Colleague</option>
                    <option>Neighbour</option>
                    <option>Other</option>
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={saving || (!editingId && contacts.length >= MAX_CONTACTS)}
                  className="w-full min-h-12 rounded-xl bg-[#91385d] text-white font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {saving ? (
                    <LoaderCircle size={19} className="animate-spin" />
                  ) : editingId ? (
                    <Save size={19} />
                  ) : (
                    <UserPlus size={19} />
                  )}

                  {editingId ? "Update Contact" : "Save Contact"}
                </button>

              </form>
            </div>
          )}

        </section>

        {/* Messages */}
        {error && (
          <div className="bg-red-50 border border-red-100 text-red-700 rounded-xl p-4 mb-5 text-sm flex gap-2">
            <AlertCircle size={18} className="shrink-0" />
            {error}
          </div>
        )}

        {message && (
          <div className="bg-green-50 border border-green-100 text-green-700 rounded-xl p-4 mb-5 text-sm">
            {message}
          </div>
        )}

        {/* Saved Contacts */}
        <section>

          <h3 className="text-lg font-bold text-[#5b0920] mb-4">
            Saved Emergency Contacts
          </h3>

          {/* Search saved contacts */}
          <div className="relative mb-4">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by name or phone number..."
              className="w-full pl-10 pr-4 py-3 border border-gray-200 bg-white rounded-xl outline-none focus:border-[#91385d]"
            />
          </div>

          {loading ? (
            <div className="text-center py-10 text-gray-500">
              <LoaderCircle className="animate-spin mx-auto mb-3" />
              Loading contacts...
            </div>
          ) : filteredContacts.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-[#d9b8c3] p-8 text-center">
              <Users size={36} className="mx-auto text-[#c58b9e]" />

              <h4 className="font-semibold text-[#5b0920] mt-3">
                {contacts.length === 0
                  ? "No contacts added yet"
                  : "No matching contacts"}
              </h4>

              <p className="text-sm text-gray-500 mt-2">
                {contacts.length === 0
                  ? "Choose people from your phonebook or add someone manually."
                  : "Try another name or phone number."}
              </p>
            </div>
          ) : (
            <div className="space-y-3">

              {filteredContacts.map((contact) => (
                <div
                  key={contact._id}
                  className="bg-white rounded-2xl border border-[#f0e2df] p-4 flex items-center gap-3"
                >

                  <div className="w-11 h-11 shrink-0 rounded-full bg-[#fbeaf0] flex items-center justify-center text-[#91385d] font-bold">
                    {contact.name.charAt(0).toUpperCase()}
                  </div>

                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-[#5b0920] truncate">
                      {contact.name}
                    </h4>

                    <p className="text-xs text-gray-500 truncate">
                      {contact.relationship} · {contact.phoneNumber}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleEdit(contact)}
                    aria-label={`Edit ${contact.name}`}
                    className="w-10 h-10 shrink-0 rounded-xl flex items-center justify-center text-[#91385d] hover:bg-[#fff1f3]"
                  >
                    <Pencil size={18} />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(contact._id)}
                    aria-label={`Delete ${contact.name}`}
                    className="w-10 h-10 shrink-0 rounded-xl flex items-center justify-center text-red-500 hover:bg-red-50"
                  >
                    <Trash2 size={18} />
                  </button>

                </div>
              ))}

            </div>
          )}

        </section>

        {/* Privacy */}
        <div className="mt-7 bg-[#f8eee9] rounded-2xl p-4 flex items-start gap-3">
          <ShieldCheck size={22} className="text-[#91385d] shrink-0 mt-1" />

          <p className="text-xs sm:text-sm text-gray-600 leading-6">
            Only the contacts you choose are saved to your GOVINDRAKSHA
            account. Emergency alert delivery is not activated yet.
          </p>
        </div>

      </main>
    </div>
  );
}

export default Contacts;
