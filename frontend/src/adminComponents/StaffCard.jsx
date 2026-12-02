import { apiRequest } from "../utils/api";
import dayjs from "dayjs";
import { Spinner, X, Warning, Trash, Prohibit } from "phosphor-react";
import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";

const StaffCard = ({ user, refetch }) => {
  const [action, setAction] = useState(null);
  const [loading, setLoading] = useState(false);
  const busy = useRef(false);
  const deleting = action === "delete";
  const label = deleting
    ? "Delete User"
    : user.blocked
      ? "Unblock User"
      : "Block User";
  const close = () => {
    if (!busy.current) setAction(null);
  };
  const submit = async () => {
    if (busy.current) return;
    busy.current = true;
    setLoading(true);
    try {
      const result = await apiRequest(
        `/api/users/${user._id}`,
        deleting
          ? { method: "DELETE" }
          : { method: "PATCH", body: { blocked: !user.blocked } },
      );
      toast.success(result.message);
      setAction(null);
      await refetch();
    } catch (error) {
      toast.error(error.message);
    } finally {
      busy.current = false;
      setLoading(false);
    }
  };
  return (
    <tr className="hover:bg-neutral-50 transition-colors">
      <td className="px-4 py-4 font-medium break-words max-w-[12rem]">
        {user.username}
      </td>
      <td className="px-4 py-4 break-all max-w-[18rem]">{user.email}</td>
      <td className="px-4 py-4 capitalize">{user.role}</td>
      <td className="px-4 py-4 whitespace-nowrap">
        {dayjs(user.createdAt).format("DD MMM YYYY")}
      </td>
      <td className="px-4 py-4">
        <span
          className={`inline-block px-2 py-1 text-xs font-medium ${user.blocked ? "bg-red-50 text-red-800" : "bg-green-100 text-green-900"}`}
        >
          {user.blocked ? "Blocked" : "Active"}
        </span>
      </td>
      <td className="px-4 py-4">
        <div className="flex items-center gap-2 whitespace-nowrap">
          <button
            type="button"
            onClick={() => setAction("block")}
            className="flex items-center gap-2 border border-neutral-300 px-3 py-2 text-green-900 hover:bg-green-50 cursor-pointer"
          >
            <Prohibit />
            {user.blocked ? "Unblock" : "Block"}
          </button>
          <button
            type="button"
            onClick={() => setAction("delete")}
            className="flex items-center gap-2 border border-red-200 px-3 py-2 text-red-800 hover:bg-red-50 cursor-pointer"
          >
            <Trash />
            Delete
          </button>
        </div>
        {action &&
          createPortal(
            <div
              className="fixed inset-0 z-[1000] bg-black/30 flex items-center justify-center"
              role="dialog"
              aria-modal="true"
              aria-label={label}
            >
              <div className="w-[40rem] max-w-[95vw] max-h-[90vh] overflow-y-auto bg-white py-4 px-6 mb-[2rem] font--inter-tight space-y-6">
                <div className="flex justify-between items-center gap-3">
                  <h2 className="text-[1.6rem] font--dm-serif-display">
                    {label}
                  </h2>
                  <button
                    type="button"
                    aria-label="Close"
                    disabled={loading}
                    onClick={close}
                  >
                    <X size={22} className="text-red-700 cursor-pointer" />
                  </button>
                </div>
                <p>
                  {label} — <strong>{user.username}</strong>?
                </p>
                <div
                  className={`flex items-start gap-2 border p-3 text-sm ${deleting || !user.blocked ? "bg-red-50 border-red-200 text-red-800" : "bg-green-50 border-green-200 text-green-900"}`}
                >
                  <Warning size={20} className="shrink-0" />
                  <p>
                    {deleting
                      ? "This account will be removed from the user list and will no longer have access. This action cannot be undone through the admin panel."
                      : user.blocked
                        ? "This user will regain access to the admin panel."
                        : "This user will lose access until their account is unblocked."}
                  </p>
                </div>
                <div className="flex gap-3">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={close}
                    className="border border-neutral-300 px-5 py-2.5 cursor-pointer disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={submit}
                    className={`flex-1 flex justify-center items-center gap-2 text-white py-2.5 cursor-pointer disabled:opacity-50 ${deleting || !user.blocked ? "bg-red-800 hover:bg-red-900" : "bg-green-900 hover:bg-green-800"}`}
                  >
                    {loading && <Spinner size={18} className="animate-spin" />}
                    {label}
                  </button>
                </div>
              </div>
            </div>,
            document.body,
          )}
      </td>
    </tr>
  );
};
export default StaffCard;
