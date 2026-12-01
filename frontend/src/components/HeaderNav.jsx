import { Link } from "react-router-dom";
import navigation from "../data/navigation";
import toSection from "../utils/toSection";
import { useLocation } from "react-router-dom";

const HeaderNav = ({ mobile = false, onNavigate }) => {
  const { pathname, hash } = useLocation();
  return (
    <ul
      className={
        mobile
          ? "pt-13 text-[#0f592e] font--inter-tight"
          : "hidden lg:flex flex-nowrap justify-end items-center gap-2 lg:gap-5 xl:gap-6 2xl:gap-8 text-[.7rem] lg:text-[.8rem] xl:text-[.9rem] 2xl:text-[.9rem] font-medium uppercase font--inter-tight"
      }
    >
      {navigation.map(({ title, path }) => (
        <li
          key={path}
          className={
            mobile
              ? "border-b border-neutral-300 last:border-b-0"
              : "whitespace-nowrap"
          }
        >
          <Link
            to={path}
            className={
              mobile
                ? "block py-[.6rem] text-[.9rem] font-medium uppercase tracking-[.1rem]"
                : "tracking-[.04rem] xl:tracking-[.08rem] 2xl:tracking-[.1rem]"
            }
            onClick={(event) => {
              if (
                !event.ctrlKey &&
                !event.metaKey &&
                !event.shiftKey &&
                !event.altKey &&
                event.button === 0
              ) {
                if (
                  path.startsWith("/#") &&
                  pathname === "/" &&
                  hash === path.slice(1)
                ) {
                  event.preventDefault();
                  toSection(path.slice(2));
                }
                onNavigate?.();
              }
            }}
          >
            {title}
          </Link>
        </li>
      ))}
    </ul>
  );
};

export default HeaderNav;
