
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Camera,
  CheckCircle,
  Clock,
  Edit3,
  LoaderCircle,
  Mail,
  Phone,
  Save,
  ShieldCheck,
  User,
  X,
  XCircle
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import BrandHeader from "../components/BrandHeader";

const API_URL = "";
const MAX_PHOTO_SIZE = 1024 * 1024;

const getStatusDetails = (status, isVerified) => {
  if (status === "approved" && isVerified) {
    return {
      label: "Approved",
      description: "Your volunteer account has been verified.",
      className: "bg-green-100 text-green-800",
      icon: CheckCircle
    };
  }

  if (status === "rejected") {
    return {
      label: "Rejected",
      description: "Your volunteer verification was rejected.",
      className: "bg-red-100 text-red-800",
      icon: XCircle
    };
  }

  if (status === "approved" && !isVerified) {
    return {
      label: "Verification pending",
      description: "Your account approval is awaiting verification.",
      className: "bg-amber-100 text-amber-800",
      icon: Clock
    };
  }

  return {
    label: "Pending",
    description: "Your volunteer verification is awaiting approval.",
    className: "bg-amber-100 text-amber-800",
    icon: Clock
  };
};

function VolunteerProfile() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const token = localStorage.getItem("token");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phoneNumber: "",
    profilePhoto: ""
  });

  const [savedForm, setSavedForm] = useState(null);

  useEffect(() => {
    if (!token) {
      navigate("/login", { replace: true });
      return;
    }

    let isMounted = true;

    const loadProfile = async () => {
      try {
        const response = await fetch(`${API_URL}/api/responder/me`, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Unable to load your volunteer profile."
          );
        }

        if (!isMounted) return;

        const responder = data.responder || {};
        const user = responder.user || {};

        const profileData = {
          fullName: user.fullName || responder.fullName || "",
          email: user.email || responder.email || "",
          phoneNumber: user.phoneNumber || responder.phoneNumber || "",
          profilePhoto: responder.profilePhoto || ""
        };

        setForm(profileData);
        setSavedForm(profileData);

      } catch (err) {
        if (isMounted) {
          setError(err.message);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadProfile();

    return () => {
      isMounted = false;
    };
  }, [token, navigate]);

  const updateField = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  const handlePhotoChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setError("");
    setMessage("");

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp"
    ];

    if (!allowedTypes.includes(file.type)) {
      setError("Please select a JPG, PNG or WebP image.");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_PHOTO_SIZE) {
      setError("Profile photo must be 1 MB or smaller.");
      event.target.value = "";
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result !== "string") {
        setError("Unable to read the selected image.");
        return;
      }

      setForm((previous) => ({
        ...previous,
        profilePhoto: reader.result
      }));
    };

    reader.onerror = () => {
      setError("Unable to read the selected image.");
    };

    reader.readAsDataURL(file);
  };

  const removePhoto = () => {
    setForm((previous) => ({
      ...previous,
      profilePhoto: ""
    }));

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const startEditing = () => {
    setError("");
    setMessage("");
    setEditing(true);
  };

  const cancelEditing = () => {
    if (savedForm) {
      setForm(savedForm);
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    setError("");
    setMessage("");
    setEditing(false);
  };

  const saveProfile = async (event) => {
    event.preventDefault();

    setError("");
    setMessage("");

    const fullName = form.fullName.trim();
    const email = form.email.trim().toLowerCase();
    const phoneNumber = form.phoneNumber.trim();

    if (!fullName || !email || !phoneNumber) {
      setError("Please complete your name, email and phone number.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please enter a valid email address.");
      return;
    }

    try {
      setSaving(true);

      const response = await fetch(`${API_URL}/api/responder/profile`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          fullName,
          email,
          phoneNumber,
          profilePhoto: form.profilePhoto
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to update your volunteer profile."
        );
      }

      const responder = data.responder || {};
      const user = responder.user || {};

      const updatedForm = {
        fullName: user.fullName || responder.fullName || fullName,
        email: user.email || responder.email || email,
        phoneNumber: user.phoneNumber || responder.phoneNumber || phoneNumber,
        profilePhoto: responder.profilePhoto ?? form.profilePhoto
      };

      setForm(updatedForm);
      setSavedForm(updatedForm);
      setEditing(false);
      setMessage(
        data.message || "Your profile has been updated successfully."
      );

      try {
        const storedUser = JSON.parse(
          localStorage.getItem("user") || "{}"
        );

        localStorage.setItem(
          "user",
          JSON.stringify({
            ...storedUser,
            fullName: updatedForm.fullName,
            email: updatedForm.email,
            phoneNumber: updatedForm.phoneNumber
          })
        );
      } catch (storageError) {
        console.warn("Unable to update cached user profile:", storageError);
      }

    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#fffaf7]">
        <LoaderCircle
          className="animate-spin text-[#7b1835]"
          size={36}
        />
      </div>
    );
  }

  if (error && !savedForm) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#fffaf7] px-4">
        <div className="w-full max-w-md bg-white rounded-2xl border border-red-200 p-6 text-center">
          <p className="text-red-700">{error}</p>
          <Link
            to="/volunteer"
            className="inline-flex mt-5 items-center gap-2 text-[#7b1835] font-semibold"
          >
            <ArrowLeft size={17} />
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const status = getStatusDetails(
    // The verification status comes from the responder record.
    // It is loaded separately below through the profile response.
    window.__volunteerVerificationStatus,
    window.__volunteerIsVerified
  );

  return (
    <div className="min-h-screen bg-[#fffaf7] text-[#3f1724]">
      <header className="bg-[#5b0920] text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-10 py-4 flex items-center justify-between gap-4">
          <BrandHeader dark compact />

          <Link
            to="/volunteer"
            className="inline-flex items-center gap-2 text-sm font-semibold hover:text-[#f2dba8] transition"
          >
            <ArrowLeft size={17} />
            Back to Dashboard
          </Link>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="mb-7">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#a46a77]">
            Volunteer account
          </p>

          <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-[#5b0920]">
            My Profile
          </h1>

          <p className="mt-2 text-sm text-gray-600">
            Manage your personal details and view your volunteer verification status.
          </p>
        </div>

        {message && (
          <div className="mb-5 flex items-center gap-2 rounded-xl bg-green-50 border border-green-200 p-4 text-sm text-green-800">
            <CheckCircle size={18} />
            {message}
          </div>
        )}

        {error && (
          <div className="mb-5 rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        <form
          onSubmit={saveProfile}
          className="overflow-hidden rounded-3xl border border-[#ead8d9] bg-white shadow-sm"
        >
          <div className="h-2 bg-gradient-to-r from-[#5b0920] via-[#91385d] to-[#e2b968]" />

          <div className="p-5 sm:p-8">
            <div className="flex justify-between items-center gap-4 mb-7">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-[#5b0920]">
                  Volunteer Information
                </h2>
                <p className="text-sm text-gray-500 mt-1">
                  Your registered account details
                </p>
              </div>

              {!editing ? (
                <button
                  type="button"
                  onClick={startEditing}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#7b1835] hover:bg-[#5b0920] px-4 py-2.5 text-sm font-semibold text-white transition"
                >
                  <Edit3 size={16} />
                  Edit Profile
                </button>
              ) : (
                <span className="text-xs font-semibold bg-amber-100 text-amber-800 rounded-full px-3 py-2">
                  Editing enabled
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-7 lg:gap-10">
              {/* Left: Profile photo */}
              <div className="flex flex-col items-center md:items-start">
                <div className="relative">
                  <div className="w-36 h-36 sm:w-40 sm:h-40 rounded-2xl overflow-hidden border border-[#ead8d9] bg-[#f8eeeb] flex items-center justify-center">
                    {form.profilePhoto ? (
                      <img
                        src={form.profilePhoto}
                        alt="Volunteer profile"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <User size={64} className="text-[#9b6575]" />
                    )}
                  </div>

                  {editing && (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="absolute -bottom-3 -right-3 w-11 h-11 rounded-full bg-[#7b1835] hover:bg-[#5b0920] text-white flex items-center justify-center shadow-md"
                      aria-label="Change profile photo"
                    >
                      <Camera size={19} />
                    </button>
                  )}
                </div>

                {editing && (
                  <div className="mt-5 flex flex-col items-center md:items-start gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="text-sm font-semibold text-[#7b1835] hover:underline"
                    >
                      Change profile photo
                    </button>

                    {form.profilePhoto && (
                      <button
                        type="button"
                        onClick={removePhoto}
                        className="text-sm text-red-600 hover:underline"
                      >
                        Remove photo
                      </button>
                    )}

                    <p className="text-xs text-gray-500">
                      JPG, PNG or WebP · Maximum 1 MB
                    </p>
                  </div>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePhotoChange}
                  className="hidden"
                  disabled={!editing}
                />
              </div>

              {/* Right: Volunteer information */}
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-3 mb-6">
                  <div className="w-11 h-11 rounded-xl bg-[#f8eeeb] flex items-center justify-center text-[#7b1835]">
                    <ShieldCheck size={23} />
                  </div>

                  <div>
                    <p className="text-xs text-gray-500 uppercase tracking-wider font-semibold">
                      Volunteer account
                    </p>
                    <p className="font-bold text-[#5b0920]">
                      GOVINDRAKSHA Volunteer
                    </p>
                  </div>
                </div>

                <div className="space-y-5">
                  <div>
                    <label
                      htmlFor="fullName"
                      className="block text-sm font-semibold text-gray-600 mb-2"
                    >
                      Full Name
                    </label>

                    {editing ? (
                      <input
                        id="fullName"
                        name="fullName"
                        type="text"
                        value={form.fullName}
                        onChange={updateField}
                        required
                        maxLength={100}
                        className="w-full rounded-xl border border-[#e5c9c5] px-4 py-3 outline-none focus:border-[#7b1835] focus:ring-2 focus:ring-[#7b1835]/10"
                      />
                    ) : (
                      <div className="rounded-xl bg-[#fffaf7] border border-[#f0dfdc] px-4 py-3 font-semibold">
                        {form.fullName || "Not provided"}
                      </div>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="phoneNumber"
                      className="block text-sm font-semibold text-gray-600 mb-2"
                    >
                      Mobile Number
                    </label>

                    {editing ? (
                      <div className="relative">
                        <Phone
                          size={17}
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                        />
                        <input
                          id="phoneNumber"
                          name="phoneNumber"
                          type="tel"
                          value={form.phoneNumber}
                          onChange={updateField}
                          required
                          maxLength={20}
                          className="w-full rounded-xl border border-[#e5c9c5] py-3 pl-10 pr-4 outline-none focus:border-[#7b1835] focus:ring-2 focus:ring-[#7b1835]/10"
                        />
                      </div>
                    ) : (
                      <div className="flex items-center gap-3 rounded-xl bg-[#fffaf7] border border-[#f0dfdc] px-4 py-3">
                        <Phone size={17} className="text-[#9b6575]" />
                        <span className="font-medium">
                          {form.phoneNumber || "Not provided"}
                        </span>
                      </div>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="email"
                      className="block text-sm font-semibold text-gray-600 mb-2"
                    >
                      Email Address
                    </label>

                    {editing ? (
                      <div className="relative">
                        <Mail
                          size={17}
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                        />
                        <input
                          id="email"
                          name="email"
                          type="email"
                          value={form.email}
                          onChange={updateField}
                          required
                          maxLength={254}
                          className="w-full rounded-xl border border-[#e5c9c5] py-3 pl-10 pr-4 outline-none focus:border-[#7b1835] focus:ring-2 focus:ring-[#7b1835]/10"
                        />
                      </div>
                    ) : (
                      <div className="flex items-center gap-3 rounded-xl bg-[#fffaf7] border border-[#f0dfdc] px-4 py-3">
                        <Mail size={17} className="text-[#9b6575]" />
                        <span className="font-medium break-all">
                          {form.email || "Not provided"}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Verification status */}
                <div className="mt-7 rounded-2xl border border-[#ead8d9] bg-[#fffaf7] p-4 sm:p-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
                    Volunteer verification status
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <ShieldCheck size={23} className="text-[#7b1835]" />

                    <span className="text-sm font-semibold">
                      Check your verification status on your dashboard.
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {editing && (
              <div className="mt-8 border-t border-[#f0dfdc] pt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
                <button
                  type="button"
                  onClick={cancelEditing}
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#e5c9c5] px-5 py-3 text-sm font-semibold text-[#5b0920] hover:bg-[#f8eeeb] disabled:opacity-50"
                >
                  <X size={17} />
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#7b1835] hover:bg-[#5b0920] px-5 py-3 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {saving ? (
                    <>
                      <LoaderCircle size={17} className="animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save size={17} />
                      Save Changes
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </form>
      </main>

      <footer className="mt-10 bg-[#3f0618] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-10 py-6 text-center text-xs text-pink-100/65">
          © {new Date().getFullYear()} GOVINDRAKSHA. All rights reserved.
        </div>
      </footer>
    </div>
  );
}

export default VolunteerProfile;
