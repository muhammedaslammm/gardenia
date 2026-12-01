import { useRef, useState } from "react";
import { Spinner, X } from "phosphor-react";
import { toast } from "sonner";
import { apiRequest } from "../../utils/api";

export default function BufferModal({ hall, title, values, close, onSaved }) {
  const [draft, setDraft] = useState({
    beforeHours: String((values?.beforeMinutes ?? 120) / 60),
    afterHours: String((values?.afterMinutes ?? 120) / 60),
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const busy = useRef(false);
  const cancel = () => {
    if (!busy.current) close();
  };
  const submit = async (event) => {
    event.preventDefault();
    if (busy.current) return;
    const parsed = {};
    for (const field of ["beforeHours", "afterHours"]) {
      const value = Number(draft[field]);
      if (
        !draft[field].trim() ||
        !Number.isFinite(value) ||
        value < 0 ||
        value > 24 ||
        !Number.isInteger(value * 4)
      ) {
        setError("Enter a value from 0 to 24 hours in 15-minute increments.");
        return;
      }
      parsed[field] = value;
    }
    busy.current = true;
    setSaving(true);
    setError("");
    try {
      const result = await apiRequest("/api/booking-settings", {
        method: "PATCH",
        body: { hallBuffers: { [hall]: parsed } },
      });
      if (!result.hallBuffers?.[hall])
        throw new Error(
          "Unexpected response. Check whether settings were saved before retrying.",
        );
      toast.success(`${title} buffer settings saved.`);
      onSaved(result);
    } catch (err) {
      setError(err.message || "Unable to save booking settings.");
    } finally {
      busy.current = false;
      setSaving(false);
    }
  };
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="buffer-title"
      className="w-[40rem] max-w-[95vw] max-h-[90vh] overflow-y-auto bg-white py-4 px-6 mb-[2rem] font--inter-tight"
    >
      <div className="flex justify-between items-center gap-3">
        <div
          id="buffer-title"
          className="text-[1.4rem] font-semibold font--inter-tight"
        >
          Update {title} Buffer
        </div>
        <button
          type="button"
          aria-label="Close"
          disabled={saving}
          onClick={cancel}
        >
          <X className="w-[1.3rem] h-[1.3rem] text-red-700 cursor-pointer" />
        </button>
      </div>
      <div className="space-y-6">
        <p>Set the preparation and clearing time for {title}.</p>
        <form onSubmit={submit} className="flex flex-col gap-6">
          <fieldset
            disabled={saving}
            className="min-w-0 grid grid-cols-1 sm:grid-cols-2 gap-3"
          >
            {[
              ["beforeHours", "Before event (hours)"],
              ["afterHours", "After event (hours)"],
            ].map(([field, label]) => (
              <div key={field} className="flex flex-col gap-1">
                <label htmlFor={field}>{label}</label>
                <input
                  id={field}
                  type="number"
                  min="0"
                  max="24"
                  step="0.25"
                  required
                  value={draft[field]}
                  onChange={(e) => {
                    setDraft((v) => ({ ...v, [field]: e.target.value }));
                    setError("");
                  }}
                  className="w-full bg-white text-sm border border-neutral-300 outline-none focus:border-green-900 p-2.5"
                />
              </div>
            ))}
          </fieldset>
          <div className="border border-neutral-200 bg-neutral-50 p-3 text-sm text-neutral-700">
            Use 0.25 hours for 15 minutes, 0.5 for 30 minutes and 0.75 for 45
            minutes. Changes affect public availability calculations, not
            existing booking times.
          </div>
          {error && (
            <p role="alert" className="text-sm text-red-700">
              {error}
            </p>
          )}
          <div className="flex gap-3 mt-2">
            <button
              type="button"
              disabled={saving}
              onClick={cancel}
              className="border border-neutral-400 px-4 py-2 cursor-pointer disabled:opacity-80"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 bg-green-900 text-white font-semibold py-2 hover:bg-green-800 transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-80"
            >
              {saving ? (
                <span className="flex justify-center items-center gap-2">
                  Saving{" "}
                  <Spinner className="animate-spin w-[1.5rem] h-[1.5rem]" />
                </span>
              ) : (
                "Save Buffer"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
