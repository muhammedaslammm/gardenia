import { CalendarCheck } from "phosphor-react";
import { useLayoutEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";

const FloatingAvailability = ({ menuOpen }) => {
  const { pathname, key } = useLocation();
  const path = pathname.replace(/\/+$/, "") || "/";
  const isHome = path === "/";
  const excluded = [
    "/gallery",
    "/check-availability",
    "/calendar",
    "/terms",
    "/careers",
  ].includes(path);
  const [bannerOutside, setBannerOutside] = useState(false);
  const [ready, setReady] = useState(false);

  // Keep the component mounted across public route changes for the exit animation.
  useLayoutEffect(() => {
    setReady(false);
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const timer = window.setTimeout(() => setReady(true), reduced ? 0 : 1020);
    return () => window.clearTimeout(timer);
  }, [key]);

  useLayoutEffect(() => {
    setBannerOutside(false);
    if (!isHome) return;
    const banner = document.getElementById("home-banner");
    if (!banner) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setBannerOutside(!entry.isIntersecting);
      },
      { threshold: 0 },
    );
    observer.observe(banner);
    return () => observer.disconnect();
  }, [isHome, key]);

  const visible = ready && !excluded && !menuOpen && (!isHome || bannerOutside);
  return (
    <div className="sticky bottom-0 z-[450] h-0 pointer-events-none">
      <div className="absolute inset-x-0 bottom-4 overflow-hidden pt-2">
        <div
          className={`w-[90%] sm:w-[90%] xl:w-[85%] mx-auto flex justify-center sm:justify-end pt-1 pb-[10px] transition-transform duration-1000 ease-in-out motion-reduce:transition-none ${visible ? "translate-x-0 translate-y-0" : "translate-y-full sm:translate-y-0 sm:translate-x-[100vw]"}`}
        >
          <Link
            to="/check-availability"
            tabIndex={visible ? 0 : -1}
            aria-hidden={!visible}
            className={`flex items-center justify-center gap-2 max-w-full text-center bg-green-900 hover:bg-green-800 text-white font--inter-tight text-sm sm:text-base font-medium px-4 py-3 rounded-md shadow-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-white ${visible ? "pointer-events-auto" : "pointer-events-none"}`}
          >
            <CalendarCheck size={22} weight="bold" aria-hidden="true" />
            Check Venue Availability
          </Link>
        </div>
      </div>
    </div>
  );
};

export default FloatingAvailability;
