
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  UserRound,
  Mail,
  Phone,
  ShieldCheck,
  Users,
  LogOut,
  ArrowLeft,
  LockKeyhole
} from "lucide-react";

import BrandHeader from "../components/BrandHeader";

function Profile() {
  const navigate = useNavigate();
  const [user, setUser] = useState({});

  useEffect(() => {
    const token = localStorage.getItem("token");

    if (!token) {
      navigate("/login");
      return;
    }

    try {
      const savedUser = JSON.parse(localStorage.getItem("user")) || {};
      setUser(savedUser);
    } catch {
      setUser({});
    }
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/");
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

          {/* REUSABLE BRAND */}
          <BrandHeader />

          {/* DESKTOP NAVIGATION */}
          <div className="hidden md:flex items-center gap-6 text-sm font-medium">

            <Link to="/dashboard" className="hover:text-[#91385d]">
              Dashboard
            </Link>

            <Link to="/contacts" className="hover:text-[#91385d]">
              My Contacts
            </Link>

            <span className="text-[#91385d] font-semibold">
              My Profile
            </span>

            <button
              onClick={handleLogout}
              className="bg-[#91385d] text-white px-5 py-2.5 rounded-full flex items-center gap-2 hover:bg-[#702746]"
            >
              <LogOut size={16} />
              Logout
            </button>

          </div>

          {/* MOBILE LOGOUT */}
          <button
            onClick={handleLogout}
            className="md:hidden text-[#91385d] p-2"
            aria-label="Logout"
          >
            <LogOut size={21} />
          </button>

        </div>
      </nav>

      {/* MAIN CONTENT */}
      <main className="max-w-5xl mx-auto px-4 sm:px-8 py-8 sm:py-12">

        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 text-sm text-[#91385d] font-semibold hover:underline mb-7"
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </Link>

        {/* PAGE HEADING */}
        <div className="mb-8">

          <p className="text-sm font-semibold tracking-widest text-[#a46a77]">
            YOUR ACCOUNT
          </p>

          <h2 className="text-3xl sm:text-4xl font-bold text-[#5b0920] mt-2">
            My Profile
          </h2>

          <p className="text-gray-500 mt-2">
            View your personal information and account details.
          </p>

        </div>

        {/* PROFILE HEADER CARD */}
        <section className="bg-white rounded-3xl border border-pink-100 shadow-sm overflow-hidden">

          <div className="h-28 sm:h-36 bg-gradient-to-r from-[#5b0920] to-[#a43e68]" />

          <div className="px-5 sm:px-8 pb-7">

            <div className="flex flex-col sm:flex-row sm:items-end gap-5 sm:gap-6 -mt-12">

              {/* PROFILE INITIALS */}
              <div className="w-24 h-24 shrink-0 rounded-full border-4 border-white bg-[#f5dfe8] flex items-center justify-center text-3xl font-bold text-[#91385d] shadow-md">
                {initials}
              </div>

              {/* USER NAME */}
              <div className="min-w-0 pb-1 sm:translate-y-5">

                <h3 className="text-xl sm:text-2xl font-bold text-[#5b0920] break-words">
                  {user.fullName || "User"}
                </h3>

                <p className="text-sm text-gray-500 mt-1">
                  GOVINDRAKSHA Member
                </p>

              </div>

              {/* ACCOUNT STATUS */}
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

          <div className="flex items-center justify-between mb-7">

            <div>
              <h3 className="text-xl font-bold text-[#5b0920]">
                Personal Information
              </h3>

              <p className="text-sm text-gray-500 mt-1">
                Your registered account details.
              </p>
            </div>

            <UserRound size={25} className="text-[#91385d]" />

          </div>

          <div className="grid sm:grid-cols-2 gap-6">

            <InfoCard
              icon={<UserRound size={20} />}
              label="Full Name"
              value={user.fullName}
            />

            <InfoCard
              icon={<Mail size={20} />}
              label="Email Address"
              value={user.email}
            />

            <InfoCard
              icon={<Phone size={20} />}
              label="Phone Number"
              value={user.phoneNumber}
            />

            <InfoCard
              icon={<ShieldCheck size={20} />}
              label="Account Role"
              value={user.role || "Woman"}
            />

          </div>

        </section>

        {/* ACCOUNT SECURITY */}
        <section className="bg-white rounded-3xl border border-pink-100 shadow-sm p-5 sm:p-8 mt-7">

          <div className="flex items-center gap-3">

            <div className="w-12 h-12 rounded-xl bg-pink-100 flex items-center justify-center text-[#91385d]">
              <LockKeyhole size={23} />
            </div>

            <div>
              <h3 className="text-lg font-bold text-[#5b0920]">
                Account Security
              </h3>

              <p className="text-sm text-gray-500">
                Your account is protected by password authentication.
              </p>
            </div>

          </div>

          <p className="text-xs text-gray-400 mt-5 leading-6">
            Passwords are not displayed on this page. Password change
            functionality can be added through a secure backend workflow.
          </p>

        </section>

        {/* EMERGENCY CONTACTS SHORTCUT */}
        <section className="bg-[#f8eee9] rounded-3xl p-5 sm:p-7 mt-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5">

          <div className="flex items-center gap-4">

            <div className="w-14 h-14 shrink-0 rounded-2xl bg-white flex items-center justify-center text-[#91385d]">
              <Users size={27} />
            </div>

            <div>
              <h3 className="font-bold text-[#5b0920]">
                Emergency Contacts
              </h3>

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

        {/* FOOTER */}
        <footer className="text-center text-xs text-gray-400 mt-12">
          © 2026 GOVINDRAKSHA. Every Draupadi deserves a Govind.
        </footer>

      </main>

    </div>
  );
}

function InfoCard({ icon, label, value }) {
  return (
    <div className="bg-[#fffaf7] border border-[#f2e5e3] rounded-2xl p-5">

      <div className="flex items-center gap-3 text-[#91385d] mb-3">
        {icon}

        <span className="text-sm font-semibold text-gray-600">
          {label}
        </span>
      </div>

      <p className="font-semibold text-gray-800 break-words">
        {value || "Not available"}
      </p>

    </div>
  );
}

export default Profile;
