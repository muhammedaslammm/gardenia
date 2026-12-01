import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import toSection from "../utils/toSection";

const ScrollToTop = () => {
  const { pathname, hash, key } = useLocation();
  useEffect(() => {
    if (pathname === "/" && hash) {
      const frame = requestAnimationFrame(() => toSection(hash.slice(1)));
      return () => cancelAnimationFrame(frame);
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname, hash, key]);
  return <Outlet />;
};

export default ScrollToTop;
