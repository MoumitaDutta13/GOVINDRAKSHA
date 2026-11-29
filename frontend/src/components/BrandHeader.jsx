
import { Link } from "react-router-dom";

function BrandHeader({ compact = false, dark = false }) {
  return (
    <Link
      to="/"
      className={`flex items-center gap-3 w-fit ${
        compact ? "gap-2" : "gap-3"
      }`}
    >
      <div
        className={`shrink-0 rounded-full overflow-hidden border-2 border-[#c99a42] shadow-sm ${
          compact ? "w-10 h-10" : "w-12 h-12 sm:w-14 sm:h-14"
        }`}
      >
        <img
          src="/govindraksha-logo.png"
          alt="GOVINDRAKSHA Logo"
          className="w-full h-full object-contain"
        />
      </div>

      <div>
        <h1
          className={`font-bold tracking-wide ${
            compact ? "text-base" : "text-lg sm:text-xl"
          } ${dark ? "text-white" : "text-[#91385d]"}`}
        >
          GOVINDRAKSHA
        </h1>

        <p
          className={`text-[9px] sm:text-xs ${
            dark ? "text-white/75" : "text-gray-500"
          }`}
        >
          Every Draupadi deserves a Govind.
        </p>
      </div>
    </Link>
  );
}

export default BrandHeader;

