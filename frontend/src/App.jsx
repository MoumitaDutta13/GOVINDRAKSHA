
import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  ShieldCheck,
  Heart,
  ArrowRight,
  Users,
  MapPin,
  Menu,
  X,
  LogOut,
  LayoutDashboard,
  Phone,
  Headset,
  Mail
} from "lucide-react";

function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem("token");

    if (!token) {
      setIsLoggedIn(false);
      return;
    }

    try {
      // The backend issues JWTs with an expiry (expiresIn: "1d").
      // Read that expiry so an old or malformed token is not treated
      // as an active login just because it exists in localStorage.
      const tokenParts = token.split(".");

      if (tokenParts.length !== 3) {
        throw new Error("Invalid token format");
      }

      const base64Payload = tokenParts[1]
        .replace(/-/g, "+")
        .replace(/_/g, "/");
      const paddedPayload = base64Payload.padEnd(
        base64Payload.length + ((4 - (base64Payload.length % 4)) % 4),
        "="
      );
      const payload = JSON.parse(window.atob(paddedPayload));

      if (!payload.exp || Date.now() >= payload.exp * 1000) {
        throw new Error("Token has expired or has no expiry");
      }

      setIsLoggedIn(true);
    } catch (error) {
      // Clear only an invalid/expired token. Keep valid login sessions.
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      setIsLoggedIn(false);
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setIsLoggedIn(false);
    setMenuOpen(false);

    navigate("/");
  };

  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="min-h-screen bg-[#fffaf7]">

      {/* NAVBAR */}
      <nav className="sticky top-0 z-50 bg-white shadow-sm border-b border-pink-100">

        <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-10 py-3">

          <div className="flex justify-between items-center gap-3">

            {/* BRAND LOGO */}
            <Link
              to="/"
              onClick={closeMenu}
              className="flex items-center gap-3 min-w-0"
            >
              <div className="w-12 h-12 sm:w-16 sm:h-16 shrink-0 rounded-full overflow-hidden border-2 border-[#c99a42] shadow-sm">
                <img
                  src="/govindraksha-logo.png"
                  alt="GOVINDRAKSHA Logo"
                  className="w-full h-full object-contain"
                />
              </div>

              <div className="min-w-0">
                <h1 className="text-lg sm:text-xl font-bold text-[#91385d]">
                  GOVINDRAKSHA
                </h1>

                <p className="text-[9px] sm:text-xs text-gray-500">
                  Every Draupadi deserves a Govind.
                </p>
              </div>
            </Link>

            {/* DESKTOP NAVIGATION */}
            <div className="hidden lg:flex items-center gap-7 text-sm font-medium text-gray-700">

              {isLoggedIn ? (
                <>
                  <Link to="/dashboard" className="hover:text-[#91385d] transition">
                    Dashboard
                  </Link>

                  <Link to="/contacts" className="hover:text-[#91385d] transition">
                    My Contacts
                  </Link>

                  <a href="#about" className="hover:text-[#91385d] transition">
                    About
                  </a>

                  <a href="#support" className="hover:text-[#91385d] transition">
                    Help & Support
                  </a>
                </>
              ) : (
                <>
                  <a href="#home" className="hover:text-[#91385d] transition">
                    Home
                  </a>

                  <a href="#about" className="hover:text-[#91385d] transition">
                    About
                  </a>

                  <a href="#features" className="hover:text-[#91385d] transition">
                    Features
                  </a>

                  <a href="#support" className="hover:text-[#91385d] transition">
                    Help & Support
                  </a>
                </>
              )}
            </div>

            {/* DESKTOP AUTH BUTTONS */}
            <div className="hidden lg:flex items-center gap-3">

              {isLoggedIn ? (
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-2 bg-[#91385d] text-white px-5 py-2.5 rounded-full hover:bg-[#702746] transition"
                >
                  <LogOut size={17} />
                  Logout
                </button>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="border border-[#91385d] text-[#91385d] px-5 py-2.5 rounded-full hover:bg-pink-50 transition"
                  >
                    Login
                  </Link>

                  <Link
                    to="/register"
                    className="bg-[#91385d] text-white px-5 py-2.5 rounded-full hover:bg-[#702746] transition"
                  >
                    Register
                  </Link>
                </>
              )}
            </div>

            {/* MOBILE MENU BUTTON */}
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="lg:hidden p-2 text-[#91385d] rounded-lg hover:bg-pink-50"
              aria-label="Toggle navigation menu"
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X size={27} /> : <Menu size={27} />}
            </button>

          </div>

          {/* MOBILE NAVIGATION */}
          {menuOpen && (
            <div className="lg:hidden mt-4 pt-4 pb-3 border-t border-pink-100 flex flex-col gap-1">

              {isLoggedIn ? (
                <>
                  <MobileLink
                    to="/dashboard"
                    icon={<LayoutDashboard size={19} />}
                    onClick={closeMenu}
                  >
                    Dashboard
                  </MobileLink>

                  <MobileLink
                    to="/contacts"
                    icon={<Phone size={19} />}
                    onClick={closeMenu}
                  >
                    My Contacts
                  </MobileLink>

                  <MobileLink
                    to="/#about"
                    onClick={closeMenu}
                  >
                    About
                  </MobileLink>

                  <MobileLink
                    to="/#support"
                    icon={<Headset size={19} />}
                    onClick={closeMenu}
                  >
                    Help & Support
                  </MobileLink>

                  <button
                    onClick={handleLogout}
                    className="flex items-center gap-3 text-left px-4 py-3 mt-2 rounded-xl text-[#91385d] font-semibold hover:bg-pink-50"
                  >
                    <LogOut size={19} />
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <MobileAnchor href="#home" onClick={closeMenu}>
                    Home
                  </MobileAnchor>

                  <MobileAnchor href="#about" onClick={closeMenu}>
                    About
                  </MobileAnchor>

                  <MobileAnchor href="#features" onClick={closeMenu}>
                    Features
                  </MobileAnchor>

                  <MobileAnchor href="#support" onClick={closeMenu}>
                    Help & Support
                  </MobileAnchor>

                  <div className="grid grid-cols-2 gap-3 mt-3 px-2">

                    <Link
                      to="/login"
                      onClick={closeMenu}
                      className="text-center border border-[#91385d] text-[#91385d] py-3 rounded-xl font-semibold"
                    >
                      Login
                    </Link>

                    <Link
                      to="/register"
                      onClick={closeMenu}
                      className="text-center bg-[#91385d] text-white py-3 rounded-xl font-semibold"
                    >
                      Register
                    </Link>

                  </div>
                </>
              )}
            </div>
          )}

        </div>
      </nav>

      {/* HERO SECTION */}
      <section
        id="home"
        className="px-6 md:px-16 py-16 md:py-20 scroll-mt-24"
      >
        <div className="max-w-7xl mx-auto grid md:grid-cols-2 gap-12 items-center">

          <div>
            <p className="text-[#91385d] font-semibold mb-5">
              WOMEN'S SAFETY • STRENGTH • SUPPORT
            </p>

            <h2 className="text-4xl md:text-6xl font-bold leading-tight text-gray-900">
              Every Draupadi

              <span className="block text-[#a43e68]">
                deserves a Govind.
              </span>
            </h2>

            <p className="text-gray-600 text-lg leading-8 mt-7">
              A woman's safety should never depend on luck.
              GOVINDRAKSHA aims to connect women with
              trusted support when they need it most.
            </p>

            <div className="flex flex-wrap gap-4 mt-8">

              {isLoggedIn ? (
                <Link
                  to="/dashboard"
                  className="bg-[#91385d] text-white px-7 py-3 rounded-full flex items-center gap-2 hover:bg-[#702746] transition"
                >
                  Go to Dashboard
                  <ArrowRight size={18} />
                </Link>
              ) : (
                <Link
                  to="/register"
                  className="bg-[#91385d] text-white px-7 py-3 rounded-full flex items-center gap-2 hover:bg-[#702746] transition"
                >
                  Get Started
                  <ArrowRight size={18} />
                </Link>
              )}

              <a
                href="#about"
                className="border border-[#91385d] text-[#91385d] px-7 py-3 rounded-full hover:bg-pink-50 transition"
              >
                Learn More
              </a>
            </div>
          </div>

          {/* ILLUSTRATION CARD */}
          <div className="bg-[#f4dce5] rounded-[35px] p-8 md:p-10 flex justify-center">

            <div className="bg-white rounded-3xl shadow-xl p-10 text-center max-w-sm w-full">

              <div className="bg-pink-100 text-[#91385d] w-24 h-24 rounded-full flex items-center justify-center mx-auto">
                <ShieldCheck size={50} />
              </div>

              <h3 className="text-2xl font-bold mt-7 text-gray-800">
                You Are Not Alone
              </h3>

              <p className="text-gray-500 mt-4 leading-7">
                A trusted community.
                A helping hand.
                A safer tomorrow.
              </p>

              <div className="bg-[#91385d] text-white rounded-xl p-4 mt-7">
                <Heart className="mx-auto mb-2" />
                <p className="font-semibold">
                  Your Safety Matters
                </p>
              </div>

            </div>
          </div>
        </div>
      </section>

      {/* ABOUT SECTION */}
      <section
        id="about"
        className="bg-white py-20 px-8 scroll-mt-24"
      >
        <div className="max-w-4xl mx-auto text-center">

          <p className="text-[#91385d] font-semibold">
            OUR INSPIRATION
          </p>

          <h2 className="text-3xl md:text-4xl font-bold mt-4">
            Inspired by a timeless bond of protection.
          </h2>

          <p className="text-gray-600 leading-8 mt-6">
            The story of Draupadi and Govind reminds us
            of the power of standing beside someone in
            their moment of need. GOVINDRAKSHA carries
            forward this spirit through technology,
            trust and community support.
          </p>
        </div>
      </section>

      {/* FEATURES SECTION */}
      <section
        id="features"
        className="py-20 px-8 md:px-16 scroll-mt-24"
      >
        <div className="text-center mb-12">

          <h2 className="text-3xl md:text-4xl font-bold">
            Your Safety, Our Priority
          </h2>

          <p className="text-gray-500 mt-4">
            Designed to make reaching trusted support easier.
          </p>
        </div>

        <div className="max-w-6xl mx-auto grid md:grid-cols-3 gap-7">

          <Feature
            icon={<ShieldCheck size={30} />}
            title="Emergency SOS"
            description="A quick way to request help from your trusted safety network."
          />

          <Feature
            icon={<MapPin size={30} />}
            title="Location Sharing"
            description="Share your location with authorized contacts during an active incident."
          />

          <Feature
            icon={<Users size={30} />}
            title="Trusted Network"
            description="Connect with trusted contacts and verified safety volunteers."
          />

        </div>
      </section>

      {/* HELP AND SUPPORT */}
      <section
        id="support"
        className="bg-white py-16 px-8 scroll-mt-24"
      >
        <div className="max-w-4xl mx-auto text-center">

          <div className="w-16 h-16 mx-auto rounded-2xl bg-pink-100 text-[#91385d] flex items-center justify-center">
            <Headset size={32} />
          </div>

          <h2 className="text-3xl font-bold mt-5 text-gray-800">
            Help & Support
          </h2>

          <p className="text-gray-600 mt-4 leading-7">
            Have questions or facing an issue?
            Feel free to reach out to us.
          </p>

          {/* CONTACT EMAIL */}
          <a
            href="mailto:govindraksha.support@gmail.com"
            className="inline-flex flex-wrap items-center justify-center gap-3 mt-7 bg-[#fff1f5] border border-pink-100 px-6 py-4 rounded-2xl text-[#91385d] font-semibold hover:bg-pink-100 transition"
          >
            <Mail size={21} />
            govindraksha.support@gmail.com
          </a>

          <p className="text-xs text-gray-400 mt-4">
            GOVINDRAKSHA Support Team
          </p>

        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#30232b] text-white py-10 px-8 md:px-16">

        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between gap-5">

          <div>
            <h2 className="text-xl font-bold">
              GOVINDRAKSHA
            </h2>

            <p className="text-gray-300 mt-2">
              Every Draupadi deserves a Govind.
            </p>
          </div>

          <p className="text-gray-400 text-sm">
            © 2026 GOVINDRAKSHA. All rights reserved.
          </p>

        </div>
      </footer>

    </div>
  );
}

// FEATURE CARD
function Feature({ icon, title, description }) {
  return (
    <div className="bg-white p-8 rounded-3xl shadow-sm border border-pink-100">

      <div className="bg-pink-100 text-[#91385d] w-14 h-14 rounded-xl flex items-center justify-center">
        {icon}
      </div>

      <h3 className="text-xl font-bold mt-6">
        {title}
      </h3>

      <p className="text-gray-500 mt-3 leading-7">
        {description}
      </p>

    </div>
  );
}

// MOBILE NAVIGATION LINK
function MobileLink({ to, icon, children, onClick }) {
  return (
    <Link
      to={to}
      onClick={onClick}
      className="flex items-center gap-3 px-4 py-3 rounded-xl text-gray-700 font-medium hover:bg-pink-50 hover:text-[#91385d] transition"
    >
      {icon}
      {children}
    </Link>
  );
}

// MOBILE ANCHOR LINK
function MobileAnchor({ href, children, onClick }) {
  return (
    <a
      href={href}
      onClick={onClick}
      className="px-4 py-3 rounded-xl text-gray-700 font-medium hover:bg-pink-50 hover:text-[#91385d] transition"
    >
      {children}
    </a>
  );
}

export default App;


