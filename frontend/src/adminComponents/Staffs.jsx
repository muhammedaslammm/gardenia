import { createPortal } from "react-dom";
import useUsers from "../hooks/useUsers.js";
import StaffBody from "./StaffBody.jsx";
import { useState } from "react";
import StaffModal from "./modals/StaffModal.jsx";

const Staffs = () => {
  const { users, refetch, loading, error } = useUsers();
  const [box, setBox] = useState(false);

  return (
    <main className="space-y-4 font--inter-tight min-w-0">
      <h1>Staffs</h1>
      <div>
        <h1 className="text-xl font-semibold">Manage Staff Accounts</h1>
        <p className="text-sm text-neutral-600">
          View and manage staff accounts and their access to the admin panel.
        </p>
      </div>
      <div className="min-w-0">
        <StaffBody
          loading={loading}
          error={error}
          users={users}
          open={setBox}
          refetch={refetch}
        />
      </div>
      {box &&
        createPortal(
          <div className="fixed inset-0 bg-black/30 flex justify-center items-center">
            <StaffModal refetch={refetch} open={setBox} />
          </div>,
          document.getElementById("modal--staff"),
        )}
    </main>
  );
};

export default Staffs;
