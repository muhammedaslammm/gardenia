import { useEffect, useState, useContext } from "react";
import { Navigate } from "react-router-dom";
import { AuthContext } from "../contexts/AuthContext.jsx";
import { toast } from "sonner";
import { Spinner } from "phosphor-react";
import { apiRequest } from "../utils/api";
import InputLabel from "./InputLabel";

const DEFAULT_HOURS = {
  main_hall: { beforeHours: 2, afterHours: 2 },
  mini_hall: { beforeHours: 2, afterHours: 2 },
};

const HALLS = [
  ["main_hall", "Main Hall"],
  ["mini_hall", "Mini Hall"],
];

const BookingSettings = () => {
  const { user } = useContext(AuthContext);
  const [values, setValues] = useState(DEFAULT_HOURS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const result = await apiRequest("/api/booking-settings");
        setValues({
          main_hall: {
            beforeHours: (result.hallBuffers?.main_hall?.beforeMinutes ?? 120) / 60,
            afterHours: (result.hallBuffers?.main_hall?.afterMinutes ?? 120) / 60,
          },
          mini_hall: {
            beforeHours: (result.hallBuffers?.mini_hall?.beforeMinutes ?? 120) / 60,
            afterHours: (result.hallBuffers?.mini_hall?.afterMinutes ?? 120) / 60,
          },
        });
      } catch (error) {
        toast.error(error.message || "Unable to load booking settings.");
      } finally {
        setLoading(false);
      }
    };
    loadSettings();
  }, []);

  const updateValue = (hall, field, value) => {
    setValues((current) => ({
      ...current,
      [hall]: { ...current[hall], [field]: value },
    }));
  };

  const saveSettings = async (event) => {
    event.preventDefault();
    const parsed = {};
    for (const [hall, config] of Object.entries(values)) {
      parsed[hall] = {};
      for (const field of ["beforeHours", "afterHours"]) {
        const value = Number(config[field]);
        if (!Number.isFinite(value) || value < 0 || value > 24 || !Number.isInteger(value * 4)) {
          toast.error("Enter a value from 0 to 24 hours in 15-minute increments.");
          return;
        }
        parsed[hall][field] = value;
      }
    }

    try {
      setSaving(true);
      await apiRequest("/api/booking-settings", {
        method: "PATCH",
        body: { hallBuffers: parsed },
      });
      toast.success("Booking settings saved.");
    } catch (error) {
      toast.error(error.message || "Unable to save booking settings.");
    } finally {
      setSaving(false);
    }
  };

  if (user?.role === "staff") return <Navigate to="/admin/events" replace />;

  if (loading) {
    return <div className="flex items-center gap-2 py-10">Loading settings <Spinner className="animate-spin" /></div>;
  }

  return (
    <main className="max-w-4xl">
      <div className="text-xl font-medium mb-2">Booking Settings</div>
      <p className="text-sm text-neutral-600 mb-6">
        Set the default preparation time before an event and clearing time after an event.
        These defaults are used for new bookings. Staff can adjust them for an individual booking.
      </p>

      <form onSubmit={saveSettings} className="space-y-6">
        {HALLS.map(([hall, title]) => (
          <section key={hall} className="bg-white border border-neutral-200 p-4 space-y-4">
            <h2 className="font-medium">{title}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                ["beforeHours", "Before event"],
                ["afterHours", "After event"],
              ].map(([field, label]) => (
                <div key={field}>
                  <InputLabel title={`${label} (hours)`} />
                  <input
                    type="number"
                    min="0"
                    max="24"
                    step="0.25"
                    className="a--input"
                    value={values[hall][field]}
                    onChange={(event) => updateValue(hall, field, event.target.value)}
                    required
                  />
                  <p className="text-xs text-neutral-500 mt-1">Use increments of 0.25 hours (15 minutes).</p>
                </div>
              ))}
            </div>
          </section>
        ))}

        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2 bg-green-800 text-white font-medium disabled:opacity-60"
        >
          {saving ? <span className="flex items-center gap-2">Saving <Spinner className="animate-spin" /></span> : "Save Settings"}
        </button>
      </form>
    </main>
  );
};

export default BookingSettings;
