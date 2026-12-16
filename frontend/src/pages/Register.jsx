
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";

import {
  User,
  Mail,
  Phone,
  Lock,
  Users,
  Building2
} from "lucide-react";

import BrandHeader from "../components/BrandHeader";

function Register() {
  const navigate = useNavigate();

  const [accountType, setAccountType] = useState("woman");

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phoneNumber: "",
    password: "",
    organizationName: ""
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleAccountTypeChange = (type) => {
    setAccountType(type);
    setError("");

    setFormData((previous) => ({
      ...previous,
      organizationName: ""
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      const endpoint =
        accountType === "volunteer"
          ? "/api/auth/register-volunteer"
          : "/api/auth/register";

      const registrationData = {
        fullName: formData.fullName,
        email: formData.email,
        phoneNumber: formData.phoneNumber,
        password: formData.password
      };

      if (accountType === "volunteer") {
        registrationData.organizationName =
          formData.organizationName.trim();
      }

      const response = await axios.post(
        endpoint,
        registrationData
      );

      if (response.data.success) {
        if (accountType === "volunteer") {
          alert(
            "Volunteer registration submitted successfully!\n\nYour account is currently pending admin verification. You will be able to access volunteer response features after your account is approved."
          );
        } else {
          alert("Account created successfully!");
        }

        navigate("/login");
      }

    } catch (error) {
      setError(
        error.response?.data?.message ||
        "Registration failed. Please try again."
      );

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fffaf7] flex flex-col">

      {/* BRAND HEADER */}
      <header className="bg-white border-b border-pink-100 shadow-sm px-5 sm:px-10 py-4">
        <div className="max-w-7xl mx-auto">
          <BrandHeader />
        </div>
      </header>

      {/* REGISTRATION SECTION */}
      <main className="flex-1 flex items-center justify-center p-5">

        <div className="bg-white w-full max-w-md rounded-3xl shadow-lg border border-pink-100 p-8">

          <div className="text-center mb-7">
            <h2 className="text-2xl font-bold text-[#91385d]">
              Create Your Account
            </h2>

            <p className="text-gray-500 text-sm mt-2">
              Join the GOVINDRAKSHA safety network.
            </p>
          </div>

          {/* ACCOUNT TYPE */}
          <div className="mb-6">

            <label className="block text-sm font-medium mb-2">
              Register As
            </label>

            <div className="grid grid-cols-2 gap-3">

              <button
                type="button"
                onClick={() => handleAccountTypeChange("woman")}
                className={`flex items-center justify-center gap-2 py-3 px-2 rounded-xl border text-sm font-semibold transition ${
                  accountType === "woman"
                    ? "bg-[#91385d] text-white border-[#91385d]"
                    : "bg-white text-gray-600 border-gray-200 hover:border-[#91385d]"
                }`}
              >
                <User size={18} />
                Women User
              </button>

              <button
                type="button"
                onClick={() => handleAccountTypeChange("volunteer")}
                className={`flex items-center justify-center gap-2 py-3 px-2 rounded-xl border text-sm font-semibold transition ${
                  accountType === "volunteer"
                    ? "bg-[#91385d] text-white border-[#91385d]"
                    : "bg-white text-gray-600 border-gray-200 hover:border-[#91385d]"
                }`}
              >
                <Users size={18} />
                Volunteer
              </button>

            </div>

            {accountType === "volunteer" && (
              <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-3 mt-3 leading-5">
                Volunteer accounts require admin verification before response features can be used.
              </p>
            )}

          </div>

          <form onSubmit={handleSubmit} className="space-y-4">

            {/* FULL NAME */}
            <div>
              <label className="block text-sm font-medium mb-2">
                Full Name
              </label>

              <div className="flex items-center border rounded-xl px-3 focus-within:border-[#91385d]">
                <User size={18} className="text-gray-400" />

                <input
                  type="text"
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleChange}
                  placeholder="Enter your full name"
                  className="w-full p-3 outline-none bg-transparent"
                  required
                />
              </div>
            </div>

            {/* EMAIL */}
            <div>
              <label className="block text-sm font-medium mb-2">
                Email Address
              </label>

              <div className="flex items-center border rounded-xl px-3 focus-within:border-[#91385d]">
                <Mail size={18} className="text-gray-400" />

                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="Enter your email"
                  className="w-full p-3 outline-none bg-transparent"
                  required
                />
              </div>
            </div>

            {/* PHONE NUMBER */}
            <div>
              <label className="block text-sm font-medium mb-2">
                Phone Number
              </label>

              <div className="flex items-center border rounded-xl px-3 focus-within:border-[#91385d]">
                <Phone size={18} className="text-gray-400" />

                <input
                  type="tel"
                  name="phoneNumber"
                  value={formData.phoneNumber}
                  onChange={handleChange}
                  placeholder="Enter your phone number"
                  className="w-full p-3 outline-none bg-transparent"
                  required
                />
              </div>
            </div>

            {/* ORGANIZATION NAME - VOLUNTEERS ONLY */}
            {accountType === "volunteer" && (
              <div>
                <label className="block text-sm font-medium mb-2">
                  Organization Name
                  <span className="text-gray-400 font-normal">
                    {" "}(Optional)
                  </span>
                </label>

                <div className="flex items-center border rounded-xl px-3 focus-within:border-[#91385d]">
                  <Building2 size={18} className="text-gray-400" />

                  <input
                    type="text"
                    name="organizationName"
                    value={formData.organizationName}
                    onChange={handleChange}
                    placeholder="Enter your organization name"
                    className="w-full p-3 outline-none bg-transparent"
                  />
                </div>
              </div>
            )}

            {/* PASSWORD */}
            <div>
              <label className="block text-sm font-medium mb-2">
                Password
              </label>

              <div className="flex items-center border rounded-xl px-3 focus-within:border-[#91385d]">
                <Lock size={18} className="text-gray-400" />

                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Create a password"
                  className="w-full p-3 outline-none bg-transparent"
                  minLength={8}
                  required
                />
              </div>

              <p className="text-xs text-gray-400 mt-1">
                Password must contain at least 8 characters.
              </p>
            </div>

            {/* ERROR MESSAGE */}
            {error && (
              <p
                role="alert"
                className="text-red-600 text-sm text-center"
              >
                {error}
              </p>
            )}

            {/* SUBMIT BUTTON */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#91385d] text-white py-3 rounded-xl font-semibold hover:bg-[#702746] transition disabled:opacity-60"
            >
              {loading
                ? "Creating Account..."
                : accountType === "volunteer"
                  ? "Register as Volunteer"
                  : "Create Account"}
            </button>

          </form>

          <p className="text-center text-sm text-gray-500 mt-6">
            Already have an account?{" "}

            <Link
              to="/login"
              className="text-[#91385d] font-semibold hover:underline"
            >
              Login
            </Link>
          </p>

        </div>
      </main>

      {/* FOOTER */}
      <footer className="text-center py-4 text-xs text-gray-400">
        © 2026 GOVINDRAKSHA. All rights reserved.
      </footer>

    </div>
  );
}

export default Register;
