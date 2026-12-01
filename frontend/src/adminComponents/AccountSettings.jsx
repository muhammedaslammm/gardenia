import { useContext, useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { PencilSimple } from "phosphor-react";
import { toast } from "sonner";
import { AuthContext } from "../contexts/AuthContext.jsx";
import { apiRequest } from "../utils/api";
import AccountUpdateModal from "./modals/AccountUpdateModal.jsx";

const sectionClass =
  "bg-white border border-neutral-300 p-4 sm:p-5 space-y-4 text-sm";
function AccountRow({ label, value, action, onClick }) {
  return (
    <div className="flex items-center justify-between gap-3 flex-wrap py-3">
      <div className="min-w-0 space-y-1">
        <p className="text-neutral-500">{label}</p>
        <p className="font-medium break-words">{value}</p>
      </div>
      <button
        type="button"
        onClick={onClick}
        className="shrink-0 border border-neutral-300 px-3 py-2 text-green-900 hover:bg-green-50 cursor-pointer flex items-center gap-2"
      >
        <PencilSimple size={18} aria-hidden="true" />
        {action}
      </button>
    </div>
  );
}
export default function AccountSettings() {
  const { user, updateAccountUser } = useContext(AuthContext);
  const [account, setAccount] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [modal, setModal] = useState(null);
  useEffect(() => {
    if (user?.role !== "owner") return;
    const controller = new AbortController();
    setLoading(true);
    setLoadError("");
    apiRequest("/api/users/account", { signal: controller.signal })
      .then(({ user: result }) => {
        if (controller.signal.aborted) return;
        if (!result || typeof result.email !== "string")
          throw new Error("Invalid account response.");
        setAccount(result);
      })
      .catch((error) => {
        if (!controller.signal.aborted) setLoadError(error.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [attempt, user?.role]);
  if (user?.role !== "owner") return <Navigate to="/admin/events" replace />;
  return (
    <main className="flex flex-col gap-4 font--inter-tight">
      <h1>Account Settings</h1>
      <div className="w-full max-w-4xl flex flex-col gap-4">
        <div>
          <h1 className="text-xl font-semibold">Your Account Details</h1>
          <p className="text-sm text-neutral-600">
            Manage your personal information and account security.
          </p>
        </div>

        {loading ? (
          <div
            role="status"
            aria-label="Loading account details"
            className="space-y-3"
          >
            {[0, 1].map((i) => (
              <div key={i} className="animation--container h-40 w-full">
                <div className="animation--mask animation--loading__effect" />
              </div>
            ))}
          </div>
        ) : loadError || !account ? (
          <div className="border border-red-200 bg-red-50 p-4 text-sm text-red-800 space-y-3">
            <p role="alert" className="text-sm text-red-800">
              {loadError || "Unable to load account details."}
            </p>
            <button
              type="button"
              className="text-sm underline cursor-pointer"
              onClick={() => setAttempt((n) => n + 1)}
            >
              Try again
            </button>
          </div>
        ) : (
          <>
            <section className={sectionClass}>
              <div className="space-y-1">
                <h2 className="font-semibold text-base">Account Information</h2>
                <p className="text-sm text-neutral-600">
                  View and manage your personal details.
                </p>
              </div>
              <div className="divide-y divide-neutral-200 border-t border-neutral-200">
                <AccountRow
                  label="Name"
                  value={account.username}
                  action="Update"
                  onClick={() => setModal("name")}
                />
                <AccountRow
                  label="Email address"
                  value={account.email}
                  action="Update"
                  onClick={() => setModal("email")}
                />
              </div>
            </section>
            <section className={sectionClass}>
              <div className="space-y-1">
                <h2 className="font-semibold text-base">
                  Password &amp; Security
                </h2>
                <p className="text-sm text-neutral-600">
                  Manage your account password.
                </p>
              </div>
              <div className="border-t border-neutral-200">
                <AccountRow
                  label="Password"
                  value="••••••••••"
                  action="Change Password"
                  onClick={() => setModal("password")}
                />
              </div>
            </section>
            {modal && (
              <AccountUpdateModal
                key={modal}
                mode={modal}
                account={account}
                onClose={() => setModal(null)}
                onSaved={(result) => {
                  setAccount(result.user);
                  updateAccountUser(result.user);
                  setModal(null);
                  toast.success(
                    result.message || "Account updated successfully.",
                  );
                }}
              />
            )}
          </>
        )}
      </div>
    </main>
  );
}
