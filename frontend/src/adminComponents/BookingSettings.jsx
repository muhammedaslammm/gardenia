import { useEffect, useState, useContext } from "react";
import { createPortal } from "react-dom";
import { Navigate } from "react-router-dom";
import { AuthContext } from "../contexts/AuthContext.jsx";
import { PencilSimple } from "phosphor-react";
import { apiRequest } from "../utils/api";
import BufferModal from "./modals/BufferModal";

const HALLS = [
  ["main_hall", "Main Hall"],
  ["mini_hall", "Mini Hall"],
];
const formatDuration = (minutes) => {
  const hours = Math.floor(minutes / 60),
    rest = minutes % 60;
  return (
    [
      hours ? `${hours} ${hours === 1 ? "hour" : "hours"}` : "",
      rest ? `${rest} min` : "",
    ]
      .filter(Boolean)
      .join(" ") || "0 min"
  );
};

export default function BookingSettings() {
  const { user } = useContext(AuthContext);
  const [values, setValues] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [modal, setModal] = useState(null);
  useEffect(() => {
    if (user?.role === "staff") return;
    const controller = new AbortController();
    setLoading(true);
    setError("");
    apiRequest("/api/booking-settings", { signal: controller.signal })
      .then((result) => {
        if (!controller.signal.aborted) setValues(result.hallBuffers);
      })
      .catch((err) => {
        if (!controller.signal.aborted)
          setError(err.message || "Unable to load booking settings.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [attempt, user?.role]);
  if (user?.role === "staff") return <Navigate to="/admin/events" replace />;
  return (
    <main className="flex flex-col gap-4 font--inter-tight">
      <h1>Booking Settings</h1>
      <div className="w-full max-w-4xl flex flex-col gap-4">
        <div>
          <h1 className="text-xl font-semibold">Venue Booking Buffers</h1>
          <p className="text-sm text-neutral-600">
            Manage each hall's preparation and clearing times for public
            availability checks.
          </p>
        </div>
        {loading ? (
          <div
            role="status"
            aria-label="Loading booking settings"
            className="grid grid-cols-1 sm:grid-cols-2 gap-3"
          >
            {HALLS.map(([hall]) => (
              <div key={hall} className="animation--container h-48 w-full">
                <div className="animation--mask animation--loading__effect" />
              </div>
            ))}
          </div>
        ) : error || !values ? (
          <div
            role="alert"
            className="border border-red-200 bg-red-50 p-4 text-sm text-red-800 space-y-3"
          >
            <p>{error || "Unable to load booking settings."}</p>
            <button
              type="button"
              className="underline cursor-pointer"
              onClick={() => setAttempt((n) => n + 1)}
            >
              Try again
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {HALLS.map(([hall, title]) => (
              <article
                key={hall}
                className="bg-white border border-neutral-300 p-4 sm:p-5 space-y-4 text-sm"
              >
                <h2 className="font-semibold text-base">{title}</h2>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="text-neutral-500">Before event</div>
                    <div className="font-medium text-lg">
                      {formatDuration(values[hall]?.beforeMinutes ?? 120)}
                    </div>
                    <p className="text-xs text-neutral-500">Preparation time</p>
                  </div>
                  <div>
                    <div className="text-neutral-500">After event</div>
                    <div className="font-medium text-lg">
                      {formatDuration(values[hall]?.afterMinutes ?? 120)}
                    </div>
                    <p className="text-xs text-neutral-500">Clearing time</p>
                  </div>
                </div>
                <div className="border-t border-neutral-200 pt-3 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setModal({ hall, title })}
                    className="border border-neutral-300 px-3 py-2 text-green-900 hover:bg-green-50 cursor-pointer flex items-center gap-2"
                  >
                    <PencilSimple size={18} aria-hidden="true" /> Update Buffer
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
      {modal &&
        createPortal(
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-100">
            <BufferModal
              key={modal.hall}
              {...modal}
              values={values[modal.hall]}
              close={() => setModal(null)}
              onSaved={(result) => {
                setValues(result.hallBuffers);
                setModal(null);
              }}
            />
          </div>,
          document.body,
        )}
    </main>
  );
}
