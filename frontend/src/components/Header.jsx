import { Phone } from "phosphor-react";
import { useLocation } from "react-router-dom";
import HeaderLogo from "./HeaderLogo";
import HeaderNav from "./HeaderNav";

const Header = ({ func }) => {
  const { pathname } = useLocation();
  const currentPath = pathname === "/" ? "home" : "other";

  return (
    <header
      className={`${
        currentPath === "home"
          ? "absolute text-white/70 lg:text-white"
          : "fixed h-[3rem] lg:h-auto bg-[#fefefe] text-[#0f592e] border-b border-neutral-400 "
      } left-0 w-full top-0 z-500`}
    >
      <nav className="relative flex justify-between items-center gap-2 h-[3rem] lg:h-[4rem] w-[95%] sm:w-[90%] xl:w-[85%] px-1 mx-auto">
        <div
          className={`absolute ${
            currentPath === "home" ? "top-4" : "top-3"
          } left-4 md:left-10 lg:hidden`}
          onClick={func}
        >
          <i className="fa-solid fa-bars text-[1.1rem] sm:text-[1.4rem] md:text-[1.5rem]"></i>
        </div>
        <HeaderLogo />

        <a href="tel:+918891813555" className="lg:hidden">
          <Phone
            className={`absolute lg:hidden ${
              currentPath === "home" ? "top-4" : "top-3"
            } right-4 md:right-10 w-5 sm:w-6 sm:h-6 md:w-7 md:h-7 h-6`}
            weight="bold"
          />
        </a>

        <HeaderNav />
      </nav>
    </header>
  );
};

export default Header;
