import { Phone } from "phosphor-react";
import HeaderLogo from "./HeaderLogo";
import HeaderNav from "./HeaderNav";

const AnimatedHeader = ({ stat, menuClick }) => {
  return (
    <header
      className={`fixed left-0 top-0 w-full bg-[#fefefe] border-b border-neutral-400 z-500 ${stat ? "translate-y-0" : "-translate-y-[200%]"} transition-transform duration-700`}
    >
      <nav className="relative flex justify-between items-center gap-2 h-[3rem] lg:h-[4rem] w-[95%] sm:w-[90%] xl:w-[85%] px-1 mx-auto">
        <div className="absolute left-4 md:left-10 top-3 lg:hidden text-[#0f592e]">
          <i
            className="fa-solid fa-bars text-[1.1rem] sm:text-[1.4rem] md:text-[1.5rem]"
            onClick={menuClick}
          ></i>
        </div>
        <HeaderLogo />

        <a href="tel:+918891813555" className="lg:hidden">
          <Phone
            className="absolute top-3 right-4 md:right-10 text-[#0f592e] w-5 sm:w-6 sm:h-6 md:w-7 md:h-7 h-6 lg:hidden"
            weight="bold"
          />
        </a>

        <div className="text-[#0f592e]">
          <HeaderNav />
        </div>
      </nav>
    </header>
  );
};

export default AnimatedHeader;
