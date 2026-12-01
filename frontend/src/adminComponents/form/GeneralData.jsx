import { events } from "../../data/admin.js";
import TimeSelector from "../TimeSelector.jsx";
import InputLabel from "../InputLabel.jsx";

const field =
  "w-full min-w-0 border border-neutral-300 bg-white p-2.5 text-sm outline-none focus:border-green-900";
const section =
  "grid grid-cols-1 md:grid-cols-[1fr_3fr] gap-4 md:gap-8 py-6 border-b border-neutral-300";

const GeneralData = ({ stage_stat, register, watch, errors, control, eventId }) => {
  const start = watch("start_time");
  const end = watch("end_time");
  const mins = (v) => {
    const [h, m] = v.split(":").map(Number);
    return h * 60 + m;
  };
  const duration = start && end ? mins(end) - mins(start) : null;
  return (
    <>
      <section className={section}>
        <div>
          <h2 className="text-lg font-medium">Booking Information</h2>
          <p className="text-sm text-neutral-600 mt-1">
            Basic information about the event and selected venue.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <InputLabel title="Event Name" error={errors.event_name} />
            <input
              className={field}
              placeholder="Enter event name"
              {...register("event_name", { required: true })}
            />
          </div>
          <div>
            <InputLabel
              title="Booking Number"
              error={errors.booking_number?.message || errors.booking_number}
            />
            <input
              type="number"
              className={field}
              placeholder="Eg: 0001"
              {...register("booking_number", { required: true })}
            />
          </div>
          <div>
            <InputLabel title="Event Type" error={errors.event} />
            <select
              className={field}
              {...register("event", { required: true })}
            >
              <option value="" disabled>
                Select an Event
              </option>
              {events.map((event) => (
                <option key={event}>{event}</option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <InputLabel title="Venue" error={errors.stage} />
            <div className="flex flex-wrap gap-5 mt-2">
              {[
                ["main_hall", "Main Hall"],
                ["mini_hall", "Mini Hall"],
              ].map(([key, label]) => (
                <label key={key} className="flex items-center gap-2 text-sm">
                  <input
                    type="radio"
                    value={key}
                    disabled={!eventId && !stage_stat[key]}
                    className="accent-green-900"
                    {...register("stage", { required: true })}
                  />
                  {label}
                </label>
              ))}
            </div>
          </div>
        </div>
      </section>
      <section className={section}>
        <div>
          <h2 className="text-lg font-medium">Event Schedule</h2>
          <p className="text-sm text-neutral-600 mt-1">
            Specify the actual start and end time of the event.
          </p>
        </div>
        <div className="space-y-4 min-w-0">
          <div className="border border-green-800 p-3 text-sm text-green-900 bg-green-100">
            <p className="font-medium">Indian Standard Time (IST)</p>
            <p>Please enter all event timings in Indian time (UTC+05:30).</p>
          </div>
          <TimeSelector
            name="start_time"
            title="Start Time"
            control={control}
          />
          <TimeSelector
            name="end_time"
            title="End Time"
            control={control}
            validate={(v) =>
              v > start || "End time must be later than start time"
            }
          />
          {duration !== null && (
            <p
              className={`p-3 text-sm ${duration > 0 ? "bg-neutral-100" : "text-red-700"}`}
            >
              {duration > 0
                ? `Event duration: ${Math.floor(duration / 60)} hr ${duration % 60} min`
                : "End time must be later than start time."}
            </p>
          )}
        </div>
      </section>
    </>
  );
};
export default GeneralData;
