import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";

import {
  UserRound,
  Mail,
  Phone,
  ShieldCheck,
  Users,
  LogOut,
  ArrowLeft,
  LockKeyhole,
  Pencil,
  Save,
  X,
  HeartPulse,
  AlertCircle,
  CheckCircle2,
  LoaderCircle
} from "lucide-react";

import BrandHeader from "../components/BrandHeader";

const emptyProfile = {
  fullName: "",
  email: "",
  phoneNumber: "",
  emergencyNotes: "",
  role: "woman"
};

function Profile() {
  const navigate = useNavigate();
  const [user, setUser] = useState(emptyProfile);
  const [formData, setFormData] = useState(emptyProfile);
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const loadProfile = useCallback(async () => {
    const token = localStorage.getItem("token");

    if (!token) {
      navigate("/login");
      return;
    }

    try {
      setIsLoading(true);
      setErrorMessage("");

      const response = await axios.get("/api/auth/profile", {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const profile = {
        ...emptyProfile,
        ...response.data.user,
        emergencyNotes: response.data.user.emergencyNotes || ""
      };

      setUser(profile);
      setFormData(profile);
      localStorage.setItem("user", JSON.stringify(profile));
    } catch (error) {
      if (error.response?.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login");
        return;
      }

      setErrorMessage(
        error.response?.data?.message ||
        "Unable to load your profile. Please check your connection and try again."
      );
    } finally {
      setIsLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/");
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((previous) => ({
      ...previous,
      [name]: value
    }));
    setErrorMessage("");
    setSuccessMessage("");
  };

  const handleEdit = () => {
    setFormData(user);
    setErrorMessage("");
    setSuccessMessage("");
    setIsEditing(true);
  };

  const handleCancel = () => {
    setFormData(user);
    setErrorMessage("");
    setIsEditing(false);
  };

  const handleSave = async (event) => {
    event.preventDefault();

    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/login");
      return;
    }

    const normalizedName = formData.fullName.trim().replace(/\s+/g, " ");
    const normalizedEmail = formData.email.trim().toLowerCase();
    const normalizedPhone = formData.phoneNumber.trim();
    const phoneDigits = normalizedPhone.replace(/[\s()+.-]/g, "");

    if (normalizedName.length < 2 || normalizedName.length > 80) {
      setErrorMessage("Full name must contain between 2 and 80 characters.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }

    if (!/^\d{7,15}$/.test(phoneDigits)) {
      setErrorMessage("Please enter a valid phone number containing 7 to 15 digits.");
      return;
    }

    if ((formData.emergencyNotes || "").trim().length > 1000) {
      setErrorMessage("Emergency notes must be 1000 characters or fewer.");
      return;
    }

    try {
      setIsSaving(true);
      setErrorMessage("");
      setSuccessMessage("");

      const response = await axios.put(
        "/api/auth/profile",
        {
          fullName: normalizedName,
          email: normalizedEmail,
          phoneNumber: normalizedPhone,
          emergencyNotes: (formData.emergencyNotes || "").trim()
        },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const updatedProfile = {
        ...emptyProfile,
        ...response.data.user,
        emergencyNotes: response.data.user.emergencyNotes || ""
      };

      setUser(updatedProfile);
      setFormData(updatedProfile);
      localStorage.setItem("user", JSON.stringify(updatedProfile));
      setIsEditing(false);
      setSuccessMessage(response.data.message || "Your profile has been updated successfully.");
    } catch (error) {
      if (error.response?.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login");
        return;
      }

      setErrorMessage(
        error.response?.data?.message ||
        "Unable to save your profile. Please try again."
      );
    } finally {
      setIsSaving(false);
    }
  };

  const initials = user.fullName
    ? user.fullName
        .trim()
        .split(" ")
        .map((word) => word[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "GU";

  return (
    <div className="min-h-screen bg-[#fffaf7] text-gray-800">
      {/* NAVBAR */}
      <nav className="sticky top-0 z-40 bg-white shadow-sm border-b border-pink-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-3 flex justify-between items-center">
          <BrandHeader />

          <div className="hidden md:flex items-center gap-6 text-sm font-medium">
            <Link to="/dashboard" className="hover:text-[#91385d]">
              Dashboard
            </Link>
            <Link to="/contacts" className="hover:text-[#91385d]">
              My Contacts
            </Link>
            <span className="text-[#91385d] font-semibold">My Profile</span>
            <button
              onClick={handleLogout}
              className="bg-[#91385d] text-white px-5 py-2.5 rounded-full flex items-center gap-2 hover:bg-[#702746]"
            >
              <LogOut size={16} />
              Logout
            </button>
          </div>

          <button
            onClick={handleLogout}
            className="md:hidden text-[#91385d] p-2"
            aria-label="Logout"
          >
            <LogOut size={21} />
          </button>
        </div>
      </nav>

      <main className="max-w-5xl mx-auto px-4 sm:px-8 py-8 sm:py-12">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 text-sm text-[#91385d] font-semibold hover:underline mb-7"
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </Link>

        <div className="mb-8">
          <p className="text-sm font-semibold tracking-widest text-[#a46a77]">
            YOUR ACCOUNT
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold text-[#5b0920] mt-2">
            My Profile
          </h2>
          <p className="text-gray-500 mt-2">
            Manage your personal details and the information you choose to share for emergencies.
          </p>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mb-6 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            <AlertCircle size={20} className="shrink-0 mt-0.5" />
            <p>{errorMessage}</p>
          </div>
        )}

        {successMessage && (
          <div
            role="status"
            className="mb-6 flex items-start gap-3 rounded-2xl border border-green-200 bg-green-50 p-4 text-sm text-green-700"
          >
            <CheckCircle2 size={20} className="shrink-0 mt-0.5" />
            <p>{successMessage}</p>
          </div>
        )}

        {isLoading ? (
          <div className="bg-white rounded-3xl border border-pink-100 p-10 flex items-center justify-center gap-3 text-[#91385d]">
            <LoaderCircle size={22} className="animate-spin" />
            <span className="font-medium">Loading your profile...</span>
          </div>
        ) : (
          <>
            {/* PROFILE HEADER CARD */}
            <section className="bg-white rounded-3xl border border-pink-100 shadow-sm overflow-hidden">
              <div className="h-28 sm:h-36 bg-gradient-to-r from-[#5b0920] to-[#a43e68]" />
              <div className="px-5 sm:px-8 pb-7">
                <div className="flex flex-col sm:flex-row sm:items-end gap-5 sm:gap-6 -mt-12">
                  <div className="w-24 h-24 shrink-0 rounded-full border-4 border-white bg-[#f5dfe8] flex items-center justify-center text-3xl font-bold text-[#91385d] shadow-md">
                    {initials}
                  </div>

                  <div className="min-w-0 pb-1 sm:translate-y-5">
                    <h3 className="text-xl sm:text-2xl font-bold text-[#5b0920] break-words">
                      {user.fullName || "User"}
                    </h3>
                    <p className="text-sm text-gray-500 mt-1">GOVINDRAKSHA Member</p>
                  </div>

                  <div className="sm:ml-auto sm:pb-2">
                    <span className="inline-flex items-center gap-2 bg-green-50 text-green-700 px-4 py-2 rounded-full text-xs font-semibold">
                      <ShieldCheck size={16} />
                      Registered Account
                    </span>
                  </div>
                </div>
              </div>
            </section>

            {/* PERSONAL INFORMATION */}
            <section className="bg-white rounded-3xl border border-pink-100 shadow-sm p-5 sm:p-8 mt-7">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-7">
                <div>
                  <h3 className="text-xl font-bold text-[#5b0920]">Personal Information</h3>
                  <p className="text-sm text-gray-500 mt-1">
                    Keep your personal and contact details up to date.
                  </p>
                </div>

                {!isEditing && (
                  <button
                    type="button"
                    onClick={handleEdit}
                    className="inline-flex items-center justify-center gap-2 bg-[#91385d] text-white px-5 py-3 rounded-xl font-semibold hover:bg-[#702746] transition"
                  >
                    <Pencil size={17} />
                    Edit Profile
                  </button>
                )}
              </div>

              {isEditing ? (
                <form onSubmit={handleSave} className="space-y-5">
                  <div className="grid sm:grid-cols-2 gap-5">
                    <FormField
                      label="Full Name"
                      name="fullName"
                      value={formData.fullName}
                      onChange={handleChange}
                      icon={<UserRound size={19} />}
                      required
                      maxLength={80}
                      autoComplete="name"
                    />

                    <FormField
                      label="Email Address"
                      name="email"
                      type="email"
                      value={formData.email}
                      onChange={handleChange}
                      icon={<Mail size={19} />}
                      required
                      maxLength={254}
                      autoComplete="email"
                    />

                    <FormField
                      label="Phone Number"
                      name="phoneNumber"
                      type="tel"
                      value={formData.phoneNumber}
                      onChange={handleChange}
                      icon={<Phone size={19} />}
                      required
                      maxLength={20}
                      autoComplete="tel"
                    />
                  </div>

                  <div>
                    <label htmlFor="emergencyNotes" className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-2">
                      <HeartPulse size={19} className="text-[#91385d]" />
                      Emergency Notes <span className="font-normal text-gray-400">(Optional)</span>
                    </label>
                    <textarea
                      id="emergencyNotes"
                      name="emergencyNotes"
                      value={formData.emergencyNotes || ""}
                      onChange={handleChange}
                      maxLength={1000}
                      rows={4}
                      placeholder="Add any information you want trusted responders to know during an emergency. Avoid sharing information you do not want stored in your account."
                      className="w-full rounded-xl border border-[#ead8df] bg-[#fffaf7] px-4 py-3 text-sm text-gray-800 outline-none transition focus:border-[#91385d] focus:ring-2 focus:ring-pink-100 resize-y"
                    />
                    <p className="text-xs text-gray-400 text-right mt-1">
                      {(formData.emergencyNotes || "").length}/1000 characters
                    </p>
                    <p className="text-xs text-gray-500 leading-5 mt-1">
                      This field is optional. Only add information you consider useful for emergency assistance.
                    </p>
                  </div>

                  <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={handleCancel}
                      disabled={isSaving}
                      className="inline-flex items-center justify-center gap-2 border border-[#d9bdc8] text-[#91385d] px-5 py-3 rounded-xl font-semibold hover:bg-pink-50 disabled:opacity-60"
                    >
                      <X size={17} />
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSaving}
                      className="inline-flex items-center justify-center gap-2 bg-[#91385d] text-white px-6 py-3 rounded-xl font-semibold hover:bg-[#702746] disabled:opacity-60"
                    >
                      {isSaving ? <LoaderCircle size={18} className="animate-spin" /> : <Save size={18} />}
                      {isSaving ? "Saving..." : "Save Changes"}
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <div className="grid sm:grid-cols-2 gap-6">
                    <InfoCard icon={<UserRound size={20} />} label="Full Name" value={user.fullName} />
                    <InfoCard icon={<Mail size={20} />} label="Email Address" value={user.email} />
                    <InfoCard icon={<Phone size={20} />} label="Phone Number" value={user.phoneNumber} />
                    <InfoCard icon={<ShieldCheck size={20} />} label="Account Role" value={user.role || "Woman"} />
                  </div>

                  <div className="mt-6 rounded-2xl border border-[#f2e5e3] bg-[#fffaf7] p-5">
                    <div className="flex items-center gap-2 text-[#91385d]">
                      <HeartPulse size={20} />
                      <h4 className="font-semibold text-gray-700">Emergency Notes</h4>
                      <span className="text-xs text-gray-400">Optional</span>
                    </div>
                    <p className="mt-3 text-sm text-gray-700 leading-6 whitespace-pre-wrap break-words">
                      {user.emergencyNotes || "No emergency notes added."}
                    </p>
                  </div>
                </>
              )}
            </section>

            {/* ACCOUNT SECURITY */}
            <section className="bg-white rounded-3xl border border-pink-100 shadow-sm p-5 sm:p-8 mt-7">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-pink-100 flex items-center justify-center text-[#91385d]">
                  <LockKeyhole size={23} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-[#5b0920]">Account Security</h3>
                  <p className="text-sm text-gray-500">
                    Your account is protected by password authentication.
                  </p>
                </div>
              </div>
              <p className="text-xs text-gray-400 mt-5 leading-6">
                Passwords are not displayed on this page. Password changes are not part of this profile update.
              </p>
            </section>

            {/* EMERGENCY CONTACTS SHORTCUT */}
            <section className="bg-[#f8eee9] rounded-3xl p-5 sm:p-7 mt-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 shrink-0 rounded-2xl bg-white flex items-center justify-center text-[#91385d]">
                  <Users size={27} />
                </div>
                <div>
                  <h3 className="font-bold text-[#5b0920]">Emergency Contacts</h3>
                  <p className="text-sm text-gray-600 mt-1">
                    Manage your trusted safety network.
                  </p>
                </div>
              </div>

              <Link
                to="/contacts"
                className="bg-[#91385d] text-white text-center px-6 py-3 rounded-xl font-semibold hover:bg-[#702746] transition"
              >
                View Contacts
              </Link>
            </section>
          </>
        )}

        <footer className="text-center text-xs text-gray-400 mt-12">
          © 2026 GOVINDRAKSHA. Every Draupadi deserves a Govind.
        </footer>
      </main>
    </div>
  );
}

function FormField({
  label,
  name,
  value,
  onChange,
  icon,
  type = "text",
  required = false,
  maxLength,
  autoComplete
}) {
  return (
    <div>
      <label htmlFor={name} className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-2">
        <span className="text-[#91385d]">{icon}</span>
        {label}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        value={value || ""}
        onChange={onChange}
        required={required}
        maxLength={maxLength}
        autoComplete={autoComplete}
        className="w-full rounded-xl border border-[#ead8df] bg-[#fffaf7] px-4 py-3 text-sm text-gray-800 outline-none transition focus:border-[#91385d] focus:ring-2 focus:ring-pink-100"
      />
    </div>
  );
}

function InfoCard({ icon, label, value }) {
  return (
    <div className="bg-[#fffaf7] border border-[#f2e5e3] rounded-2xl p-5 min-w-0">
      <div className="flex items-center gap-3 text-[#91385d] mb-3">
        {icon}
        <span className="text-sm font-semibold text-gray-600">{label}</span>
      </div>
      <p className="font-semibold text-gray-800 break-words">
        {value || "Not available"}
      </p>
    </div>
  );
}

export default Profile;