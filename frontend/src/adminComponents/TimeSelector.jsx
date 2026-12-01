import { useRef, useState, useId, useEffect } from "react";
import { Controller } from "react-hook-form";
import InputLabel from "./InputLabel.jsx";

const field =
  "w-full min-w-0 border border-neutral-300 bg-white p-2.5 text-sm outline-none focus:border-green-900";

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
    <div className="relative min-w-0 flex-1 basis-0">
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

export default function TimeSelector({ name, title, control, validate }) {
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
                    className={`px-2 sm:px-3 py-2.5 text-sm cursor-pointer ${h && period === p ? "bg-green-900 text-white" : "bg-white text-neutral-700"}`}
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

