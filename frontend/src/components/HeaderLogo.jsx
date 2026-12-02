import { Link } from "react-router-dom";

const HeaderLogo = () => (
  <Link
    to="/"
    className="absolute top-0 left-1/2 -translate-x-1/2 lg:static lg:-translate-x-[1.3rem] shrink-0 self-start w-[7.5rem] h-[4rem] sm:w-[9rem] sm:h-[4.8rem] lg:w-[10rem] lg:h-[6rem] bg-green-900 rounded-b-[1.5rem] overflow-hidden"
  >
    <img
      src="/logo/gardenia-logo-2.png"
      alt="Gardenia Convention Center"
      className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-[5.25rem] sm:h-[6.3rem] lg:h-[7rem] max-w-none object-contain"
    />
  </Link>
);

export default HeaderLogo;
