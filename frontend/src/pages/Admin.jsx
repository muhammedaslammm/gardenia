import { Navigate, Outlet } from "react-router-dom";
import Sidebar from "../adminComponents/Sidebar.jsx";
import useSideBar from "../hooks/useSideBar";
import { AuthContext } from "../contexts/AuthContext";
import { useContext } from "react";
import { toast, Toaster } from "sonner";
import { useUser } from "../hooks/useUser.js";
import AdminHeader from "../adminComponents/AdminHeader.jsx";
import LoadingPage from "../adminComponents/shimmer/LoadingPage.jsx";

const Admin = () => {
  const { user, authStatus, authError, retryAuthCheck } =
    useContext(AuthContext);

  const { getPageInfo, getSideBarContents } = useSideBar(user?.role);
  const content = getSideBarContents();
  const data = getPageInfo();
  const { logoutStat } = useUser();

  if (authStatus === "loading") {
    return <LoadingPage />;
  }

  if (authStatus === "error") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 px-5 text-center">
        <p className="text-neutral-700">{authError}</p>

        <button
          onClick={retryAuthCheck}
          className="bg-[#0f592e] text-white px-5 py-2 rounded-md"
        >
          Retry
        </button>
      </div>
    );
  }

  if (authStatus === "unauthenticated" || !user) {
    return <Navigate to="/admin-login" replace />;
  }

  return (
    <>
      <Toaster position="top-center" richColors />

      <section className="admin flex relative font--inter-tight">
        <Sidebar
          content={content}
          page_slug={data?.slug}
          username={user.username}
        />

        <AdminHeader stat={logoutStat} />

        <div className="absolute top-9 sm:top-0 left-0 sm:left-[12rem] right-0 min-h-screen bg-[#0f592e]/1 px-3 sm:px-5 py-3 space-y-3 sm:space-y-4 pb-[5rem]">
          <Outlet />
        </div>
      </section>
    </>
  );
};

export default Admin;
