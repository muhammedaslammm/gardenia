import { Link } from "react-router-dom";
import HeaderNav from "./HeaderNav";

const FullNavBar = ({ state, func }) => {
  return (
    <div
      className={`fixed left-0 top-0 w-full h-screen overflow-y-auto z-1000 ${
        state ? "translate-x-0" : "translate-x-full"
      } transition-all text-black bg-white backdrop-blur-[20px] `}
    >
      <nav className="w-[90%] mx-auto my-2 space-y-4">
        <div className="relative w-full">
          <Link to="/" onClick={func}>
            <img
              src="/logo/gardenia-logo.png"
              alt="gardenia logo"
              className="absolute left-0 top-0 w-[5rem] object-cover -translate-y-1"
            />
          </Link>

          <i
            className="absolute right-2 top-1 fa-solid fa-xmark text-[1.1rem]"
            onClick={func}
          ></i>
        </div>
        <HeaderNav mobile onNavigate={func} />
      </nav>
    </div>
  );
};

export default FullNavBar;
