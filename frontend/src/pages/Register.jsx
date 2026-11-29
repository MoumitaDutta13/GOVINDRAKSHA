
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";

import {
  User,
  Mail,
  Phone,
  Lock
} from "lucide-react";

import BrandHeader from "../components/BrandHeader";

function Register() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phoneNumber: "",
    password: "",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      const response = await axios.post("/api/auth/register", formData);

      if (response.data.success) {
        alert("Account created successfully!");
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
            </div>

            {/* ERROR MESSAGE */}
            {error && (
              <p className="text-red-600 text-sm text-center">
                {error}
              </p>
            )}

            {/* SUBMIT BUTTON */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#91385d] text-white py-3 rounded-xl font-semibold hover:bg-[#702746] transition disabled:opacity-60"
            >
              {loading ? "Creating Account..." : "Create Account"}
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
