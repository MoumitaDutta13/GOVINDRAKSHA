
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";

import {
  Mail,
  Lock,
  ArrowRight
} from "lucide-react";

import BrandHeader from "../components/BrandHeader";

function Login() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    email: "",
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
      const response = await axios.post(
        "/api/auth/login",
        formData
      );

      if (response.data.success) {
        const loggedInUser = response.data.user;

        localStorage.setItem("token", response.data.token);

        localStorage.setItem(
          "user",
          JSON.stringify(loggedInUser)
        );

        alert("Login successful!");

        if (loggedInUser.role === "admin") {
          navigate("/admin", { replace: true });

        } else if (loggedInUser.role === "volunteer") {
          navigate("/volunteer", { replace: true });

        } else if (loggedInUser.role === "woman") {
          navigate("/dashboard", { replace: true });

        } else {
          localStorage.removeItem("token");
          localStorage.removeItem("user");

          setError("Invalid account role. Please contact support.");
        }
      }

    } catch (error) {
      setError(
        error.response?.data?.message ||
        "Login failed. Please check your credentials."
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

      {/* LOGIN SECTION */}
      <main className="flex-1 flex items-center justify-center p-5">

        <div className="bg-white w-full max-w-md rounded-3xl shadow-lg border border-pink-100 p-8">

          <div className="text-center mb-8">

            <h2 className="text-2xl font-bold text-[#91385d]">
              Welcome Back
            </h2>

            <p className="text-gray-500 text-sm mt-2">
              Login to access your GOVINDRAKSHA account.
            </p>

          </div>

          <form onSubmit={handleSubmit} className="space-y-5">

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
                  placeholder="Enter your password"
                  className="w-full p-3 outline-none bg-transparent"
                  required
                />
              </div>
            </div>

            {error && (
              <p className="text-red-600 text-sm text-center">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#91385d] text-white py-3 rounded-xl font-semibold flex items-center justify-center gap-2 hover:bg-[#702746] transition disabled:opacity-60"
            >
              {loading ? "Logging In..." : "Login"}

              {!loading && <ArrowRight size={18} />}
            </button>

          </form>

          <p className="text-center text-sm text-gray-500 mt-7">
            Don't have an account?{" "}

            <Link
              to="/register"
              className="text-[#91385d] font-semibold hover:underline"
            >
              Register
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

export default Login;
