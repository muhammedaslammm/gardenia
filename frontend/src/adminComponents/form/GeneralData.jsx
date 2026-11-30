import { useRef, useState, useId, useEffect } from "react";
import { events } from "../../data/admin.js";
import { Controller } from "react-hook-form";
import InputLabel from "../InputLabel.jsx";

const field =
  "w-full min-w-0 border border-neutral-300 bg-white p-2.5 text-sm outline-none focus:border-green-900";
const section =
  "grid grid-cols-1 md:grid-cols-[1fr_3fr] gap-4 md:gap-8 py-6 border-b border-neutral-300";

// A controlled combobox avoids native select type-ahead differences.
function TimePartSelector({ value, onChange, onBlur, inputRef, title, min, max, part }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const id = useId();
  const input = useRef(null);
  const options = Array.from({ length: max - min + 1 }, (_, i) => String(i + min).padStart(2, "0"));
  const matches = options.filter(v => !query || v.startsWith(query) || String(Number(v)).startsWith(query));
  useEffect(() => {
    if (open && matches[active]) {
      document.getElementById(`${id}-${matches[active]}`)?.scrollIntoView({ block: "nearest" });
    }
  }, [open, active, query, id]);
  const choose = (v) => {
    onChange(v);
    setOpen(false);
    setQuery("");
  };
  const show = () => {
    setQuery("");
    setActive(Math.max(0, options.indexOf(value)));
    setOpen(true);
  };
  const finish = () => {
    const exact = options.find(v => query && Number(v) === Number(query));
    if (exact) onChange(exact);
    setOpen(false);
    setQuery("");
    onBlur();
  };
  return (
    <div className="relative min-w-[4rem] flex-1 basis-0">
      <div className="relative">
        <input
          ref={el => { input.current = el; inputRef?.(el); }}
          role="combobox"
          aria-label={`${title} ${part}`}
          aria-expanded={open}
          aria-controls={id}
          aria-autocomplete="list"
          aria-activedescendant={open && matches[active] ? `${id}-${matches[active]}` : undefined}
          autoComplete="off"
          inputMode="numeric"
          placeholder={part === "hour" ? "Hour" : "Minute"}
          className={`${field} pr-7`}
          value={open ? query : value}
          onFocus={show}
          onClick={() => { if (!open) show(); }}
          onBlur={finish}
          onChange={e => {
            const next = e.target.value.replace(/[^0-9]/g, "").slice(0, 2);
            setQuery(next);
            setActive(0);
            setOpen(true);
            const exact = options.find(v => next && Number(v) === Number(next));
            if (exact && next.length === 2) choose(exact);
          }}
          onKeyDown={e => {
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              if (!open) show();
              else setActive(i => Math.max(0, Math.min(matches.length - 1, i + (e.key === "ArrowDown" ? 1 : -1))));
            } else if (e.key === "Enter" && open) {
              e.preventDefault();
              const exact = options.find(v => query && Number(v) === Number(query));
              if (exact || matches[active]) choose(exact || matches[active]);
            } else if (e.key === "Escape" && open) {
              e.preventDefault();
              setOpen(false);
              setQuery("");
            } else if (!open && /^\d$/.test(e.key)) {
              e.preventDefault();
              setQuery(e.key);
              setActive(0);
              setOpen(true);
            }
          }}
        />
        <button type="button" tabIndex={-1} aria-label={`Show ${title} ${part}s`} className="absolute right-2 top-1/2 -translate-y-1/2 text-xs" onMouseDown={e => e.preventDefault()} onClick={() => { if (open) { setOpen(false); setQuery(""); } else { input.current?.focus(); show(); } }}>▾</button>
      </div>
      {open && (
        <ul id={id} role="listbox" className="absolute z-30 mt-1 max-h-60 w-full overflow-y-auto border border-neutral-300 bg-white text-sm">
          {matches.map((v, i) => (
            <li key={v} id={`${id}-${v}`} role="option" aria-selected={v === value}
              className={`cursor-pointer px-3 py-2 ${i === active ? "bg-green-100" : "hover:bg-neutral-100"}`}
              onMouseDown={e => e.preventDefault()} onClick={() => choose(v)}>{v}</li>
          ))}
          {!matches.length && <li className="px-2 py-2 text-neutral-500">{String(min).padStart(2, "0")}–{String(max).padStart(2, "0")}</li>}
        </ul>
      )}
    </div>
  );
}

function TimeSelector({ name, title, control, validate }) {
  return (
    <Controller
      name={name}
      control={control}
      rules={{ required: "Select a time", validate }}
      render={({ field: f, fieldState }) => {
        const [h, m] = (f.value || "").split(":");
        const hour = h ? String(Number(h) % 12 || 12).padStart(2, "0") : "";
        const period = h && Number(h) >= 12 ? "PM" : "AM";
        const change = (hh, mm, pp) =>
          f.onChange(
            `${String((Number(hh || "12") % 12) + (pp === "PM" ? 12 : 0)).padStart(2, "0")}:${mm || "00"}`,
          );
        return (
          <div className="space-y-1">
            <InputLabel title={title} error={fieldState.error?.message} />
            <div className="flex items-center gap-2">
              <TimePartSelector
                min={1}
                max={12}
                part="hour"
                title={title}
                value={hour}
                inputRef={f.ref}
                onBlur={f.onBlur}
                onChange={v => change(v, m, period)}
              />
              <span>:</span>
              <TimePartSelector
                title={title}
                min={0}
                max={59}
                part="minute"
                value={m || ""}
                onBlur={f.onBlur}
                onChange={v => change(hour, v, period)}
              />
              <div className="flex shrink-0 border border-neutral-300">
                {["AM", "PM"].map((p) => (
                  <button
                    key={p}
                    type="button"
                    aria-pressed={!!h && period === p}
                    onClick={() => change(hour, m, p)}
                    className={`px-3 py-2.5 text-sm cursor-pointer ${h && period === p ? "bg-green-900 text-white" : "bg-white text-neutral-700"}`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          </div>
        );
      }}
    />
  );
}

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
