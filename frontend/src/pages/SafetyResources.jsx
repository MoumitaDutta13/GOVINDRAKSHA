
import { Link } from "react-router-dom";

import {
  ArrowLeft,
  ShieldCheck,
  Phone,
  MapPin,
  Users,
  AlertTriangle,
  Car,
  Eye,
  HeartHandshake
} from "lucide-react";

import BrandHeader from "../components/BrandHeader";

function SafetyResources() {
  return (
    <div className="min-h-screen bg-[#fffaf7] text-gray-800">

      {/* BRAND HEADER */}
      <nav className="sticky top-0 z-30 bg-white border-b border-pink-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-3 flex items-center gap-4">

          <Link
            to="/dashboard"
            aria-label="Back to dashboard"
            className="w-10 h-10 shrink-0 rounded-full bg-[#fff1f3] flex items-center justify-center text-[#91385d]"
          >
            <ArrowLeft size={20} />
          </Link>

          <BrandHeader compact />

        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-4 sm:px-8 py-8 sm:py-12">

        {/* PAGE INTRODUCTION */}
        <section className="mb-9">

          <p className="text-xs sm:text-sm font-semibold tracking-widest text-[#a46a77]">
            YOUR SAFETY MATTERS
          </p>

          <h2 className="text-3xl sm:text-4xl font-bold text-[#5b0920] mt-2">
            Safety Resources
          </h2>

          <p className="text-gray-500 mt-3 max-w-2xl leading-7">
            Practical safety guidance and important emergency contacts,
            all in one place. Stay informed, stay prepared, and remember
            that asking for help is always okay.
          </p>

        </section>

        {/* EMERGENCY HELPLINES */}
        <section className="bg-white border border-pink-100 rounded-3xl shadow-sm p-5 sm:p-8">

          <div className="flex items-center gap-3 mb-2">

            <div className="w-11 h-11 rounded-xl bg-[#fbeaf0] flex items-center justify-center text-[#91385d]">
              <Phone size={23} />
            </div>

            <div>
              <h3 className="text-xl font-bold text-[#5b0920]">
                Emergency Helplines
              </h3>

              <p className="text-sm text-gray-500">
                Important numbers to contact when you need assistance.
              </p>
            </div>

          </div>

          <div className="grid sm:grid-cols-2 gap-4 mt-6">

            {/* 112 */}
            <div className="border border-[#f2e5e3] bg-[#fffaf7] rounded-2xl p-5">

              <p className="text-sm font-semibold text-gray-500">
                Unified Emergency Number
              </p>

              <h4 className="text-3xl font-extrabold text-[#5b0920] mt-2">
                112
              </h4>

              <p className="text-sm text-gray-600 mt-2 leading-6">
                For urgent emergencies requiring police, fire or other
                emergency response assistance.
              </p>

              <a
                href="tel:112"
                className="inline-flex items-center justify-center gap-2 mt-5 w-full bg-[#91385d] text-white py-3 rounded-xl font-semibold hover:bg-[#702746] transition"
              >
                <Phone size={17} />
                Call 112
              </a>

            </div>

            {/* NCW */}
            <div className="border border-[#f2e5e3] bg-[#fffaf7] rounded-2xl p-5">

              <p className="text-sm font-semibold text-gray-500">
                National Commission for Women
              </p>

              <h4 className="text-3xl font-extrabold text-[#5b0920] mt-2">
                14490
              </h4>

              <p className="text-sm text-gray-600 mt-2 leading-6">
                NCW's 24×7 women’s helpline for assistance and support.
              </p>

              <a
                href="tel:14490"
                className="inline-flex items-center justify-center gap-2 mt-5 w-full border border-[#91385d] text-[#91385d] py-3 rounded-xl font-semibold hover:bg-pink-50 transition"
              >
                <Phone size={17} />
                Call 14490
              </a>

            </div>

          </div>

          <p className="text-xs text-gray-400 mt-5 leading-6">
            Helpline availability and services may vary. In an immediate
            emergency, try 112. GOVINDRAKSHA does not operate these
            government helplines.
          </p>

        </section>

        {/* SAFETY GUIDELINES */}
        <section className="mt-8">

          <div className="mb-5">
            <h3 className="text-xl sm:text-2xl font-bold text-[#5b0920]">
              Everyday Safety Guidelines
            </h3>

            <p className="text-sm text-gray-500 mt-1">
              A few practical habits that can help you stay prepared.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">

            <SafetyCard
              icon={<MapPin size={23} />}
              title="While Travelling"
              tips={[
                "Plan your route before starting your journey.",
                "Share your trip details with someone you trust.",
                "Prefer familiar and well-lit routes whenever possible."
              ]}
            />

            <SafetyCard
              icon={<Car size={23} />}
              title="Using Public Transport"
              tips={[
                "Check the vehicle and route details before boarding.",
                "Stay aware of your surroundings.",
                "If you feel unsafe, move towards a populated area or seek help."
              ]}
            />

            <SafetyCard
              icon={<Eye size={23} />}
              title="Stay Aware"
              tips={[
                "Keep your phone accessible and sufficiently charged.",
                "Trust your instincts when a situation feels uncomfortable.",
                "Move to a safer, populated place if you feel threatened."
              ]}
            />

            <SafetyCard
              icon={<Users size={23} />}
              title="Stay Connected"
              tips={[
                "Keep trusted emergency contacts updated.",
                "Let someone you trust know about your plans.",
                "Reach out for help when you need it."
              ]}
            />

          </div>

        </section>

        {/* GOVINDRAKSHA SUPPORT */}
        <section className="mt-8 bg-[#f8eee9] border border-[#f0e2df] rounded-3xl p-5 sm:p-8">

          <div className="flex flex-col sm:flex-row sm:items-center gap-5">

            <div className="w-14 h-14 shrink-0 rounded-2xl bg-white flex items-center justify-center text-[#91385d]">
              <HeartHandshake size={29} />
            </div>

            <div className="flex-1">

              <h3 className="text-lg font-bold text-[#5b0920]">
                Your Trusted Support Network
              </h3>

              <p className="text-sm text-gray-600 mt-2 leading-6">
                Keep your trusted people close. Add or update your
                emergency contacts so you can easily find their details
                when you need them.
              </p>

            </div>

            <Link
              to="/contacts"
              className="inline-flex items-center justify-center gap-2 bg-[#91385d] text-white px-6 py-3 rounded-xl font-semibold hover:bg-[#702746] transition"
            >
              <Users size={18} />
              Manage Contacts
            </Link>

          </div>

        </section>

        {/* IMPORTANT REMINDER */}
        <section className="mt-7 flex items-start gap-3 px-1">

          <AlertTriangle size={20} className="text-[#a46a77] shrink-0 mt-1" />

          <p className="text-xs sm:text-sm text-gray-500 leading-6">
            These guidelines are general safety suggestions, not a
            guarantee of protection. If you are in immediate danger,
            move to a safer place if possible and contact emergency
            services directly.
          </p>

        </section>

        {/* FOOTER */}
        <footer className="text-center text-xs text-gray-400 mt-12 pb-4">
          © 2026 GOVINDRAKSHA. Every Draupadi deserves a Govind.
        </footer>

      </main>

    </div>
  );
}

function SafetyCard({ icon, title, tips }) {
  return (
    <div className="bg-white border border-pink-100 rounded-2xl p-5 sm:p-6 shadow-sm">

      <div className="flex items-center gap-3 mb-4">

        <div className="w-11 h-11 rounded-xl bg-[#fbeaf0] flex items-center justify-center text-[#91385d] shrink-0">
          {icon}
        </div>

        <h4 className="font-bold text-[#5b0920]">
          {title}
        </h4>

      </div>

      <ul className="space-y-3">

        {tips.map((tip, index) => (
          <li
            key={index}
            className="flex items-start gap-2.5 text-sm text-gray-600 leading-6"
          >

            <ShieldCheck
              size={16}
              className="text-[#a46a77] shrink-0 mt-1"
            />

            <span>{tip}</span>

          </li>
        ))}

      </ul>

    </div>
  );
}

export default SafetyResources;
