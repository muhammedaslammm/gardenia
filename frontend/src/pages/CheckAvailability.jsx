import { useRef, useState } from "react";
import { toast, Toaster } from "sonner";
import { apiRequest } from "../utils/api";
import {
  CalendarClock,
  CheckCircle,
  CircleAlert,
  LoaderCircle,
  Info,
  Send,
} from "lucide-react";

const venues = { main_hall: "Main Hall", mini_hall: "Mini Hall" };
const events = [
  "Wedding",
  "Reception",
  "Engagements",
  "Conference & Seminar",
  "Meetings & Workshops",
  "Product Launch",
  "Award Functions",
  "Exhibitions and Trade fairs",
  "Training Sessions",
  "Other",
];
const today = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
const formatTime = (time) => {
  const [h, m] = time.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
};
const inputClass =
  "w-full border border-neutral-300 rounded-md px-3 py-2 bg-white min-w-0 h-10 focus:outline-green-800";
const primary =
  "w-full bg-green-900 hover:bg-green-800 text-white rounded-md px-4 py-3 font-medium cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed";

export default function CheckAvailability() {
  const [stage, setStage] = useState("main_hall");
  const [date, setDate] = useState("");
  const [result, setResult] = useState(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const guard = useRef(false);
  const resetResult = () => {
    setResult(null);
    setSent(false);
    setError("");
    setSubmitError("");
  };
  const check = async (e) => {
    e.preventDefault();
    if (guard.current) return;
    if (!date || date < today()) {
      setError("Please choose today or a future date.");
      return;
    }
    guard.current = true;
    setBusy("check");
    setResult(null);
    setError("");
    setSubmitError("");
    try {
      const data = await apiRequest(
        `/api/public/availability?${new URLSearchParams({ date, stage })}`,
        { credentials: "omit" },
      );
      const validTime = (t) =>
        typeof t === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(t);
      const hasFrom = data?.availableFrom !== undefined;
      const hasUntil = data?.availableUntil !== undefined;
      if (
        !["available", "limited", "unavailable"].includes(data?.status) ||
        (hasFrom && hasUntil) ||
        (hasFrom && !validTime(data.availableFrom)) ||
        (hasUntil && !validTime(data.availableUntil)) ||
        (data.status === "limited" && !hasFrom && !hasUntil) ||
        (data.status === "unavailable" && (hasFrom || hasUntil))
      )
        throw new Error("Unable to read availability. Please try again.");
      setResult(data);
    } catch (err) {
      setError("Unable to check availability. Please try again shortly.");
    } finally {
      guard.current = false;
      setBusy("");
    }
  };
  const submit = async (e) => {
    e.preventDefault();
    if (guard.current || !result || sent) return;
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    if (
      !fields.name.trim() ||
      !/^\d{10}$/.test(fields.contact_number.trim()) ||
      date < today()
    ) {
      setSubmitError("Please verify your name, phone number and event date.");
      return;
    }
    const form = e.currentTarget;
    guard.current = true;
    setBusy("submit");
    setSubmitError("");
    try {
      await apiRequest("/api/enquiries", {
        method: "POST",
        credentials: "omit",
        body: {
          name: fields.name.trim(),
          email: fields.email.trim(),
          contact_number: fields.contact_number.trim(),
          event: fields.event,
          stage,
          event_date: date,
        },
      });
      setSent(true);
      toast.success("Enquiry submitted successfully.", {
        description: "Our team will contact you to discuss your event.",
      });
      form.reset();
    } catch (err) {
      setSubmitError(
        "Unable to confirm submission. Please contact our team before retrying.",
      );
    } finally {
      guard.current = false;
      setBusy("");
    }
  };
  const EnquiryIcon = submitError
    ? CircleAlert
    : sent
      ? CheckCircle
      : result
        ? CalendarClock
        : Info;
  const status = result?.status;
  const Icon =
    error || status === "unavailable"
      ? CircleAlert
      : result
        ? CheckCircle
        : Info;
  const heading =
    status === "unavailable"
      ? "Unavailable"
      : result?.availableFrom
        ? `Available from ${formatTime(result.availableFrom)}`
        : result?.availableUntil
          ? `Available before ${formatTime(result.availableUntil)}`
          : "Available";
  return (
    <section className="bg-[#fefefe] px-4 pt-18 sm:pt-[5.5rem] lg:pt-[6rem] pb-10 md:pb-14 font--inter-tight min-h-dvh">
      <Toaster position="top-center" richColors />
      <div className="max-w-5xl mx-auto flex flex-col gap-6 md:gap-8">
        <header className="space-y-3 text-center">
          <h1 className="font--dm-serif-display text-2xl md:text-3xl text-green-950">
            Plan Your Special Occasion
          </h1>
          <p className="font--marriweather text-base md:text-[1.1rem] text-neutral-700 leading-relaxed">
            Check venue availability for your preferred event date.
          </p>
        </header>
        <div className="bg-white border border-neutral-200 rounded-xl p-5 md:p-8 shadow-sm grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-0">
          <form
            onSubmit={check}
            className="min-w-0 flex flex-col gap-4 md:pr-8"
          >
            <div className="md:space-y-1">
              <h2 className="font--dm-serif-display text-xl md:text-2xl text-green-950">
                Check Availability
              </h2>
              <p className="font--marriweather text-sm md:text-base text-neutral-700 leading-relaxed">
                Find availability for your preferred date.
              </p>
            </div>
            <fieldset
              disabled={!!busy}
              className="min-w-0 space-y-4 text-sm md:text-base disabled:opacity-70"
            >
              <legend className="font-medium mb-2">Preferred Venue</legend>
              <div className="grid grid-cols-2 gap-3">
                {Object.entries(venues).map(([value, label]) => (
                  <label
                    key={value}
                    className={`flex items-center gap-2 border rounded-md p-3 cursor-pointer ${stage === value ? "border-green-800 bg-green-50 text-green-900" : "border-neutral-300"}`}
                  >
                    <input
                      type="radio"
                      name="venue"
                      value={value}
                      checked={stage === value}
                      onChange={() => {
                        setStage(value);
                        resetResult();
                      }}
                      className="accent-green-900 shrink-0"
                    />
                    {label}
                  </label>
                ))}
              </div>
              <label className="block space-y-2">
                <span className="font-medium">Preferred Event Date</span>
                <input
                  type="date"
                  required
                  min={today()}
                  value={date}
                  onChange={(e) => {
                    setDate(e.target.value);
                    resetResult();
                  }}
                  className={inputClass}
                />
              </label>
            </fieldset>
            <div className="mt-auto flex flex-col gap-4">
              <div
                aria-live="polite"
                className={`flex gap-3 rounded-md p-4 text-base items-start ${error || status === "unavailable" ? "bg-red-50 text-red-900" : result ? "bg-green-50 text-green-900" : "bg-neutral-100 text-neutral-600"}`}
              >
                <Icon size={20} className="shrink-0 mt-0.5" />
                <div className="min-w-0 space-y-1 break-words">
                  {error ? (
                    <p
                      className="font--marriweather text-sm md:text-base leading-relaxed"
                      role="alert"
                    >
                      {error}
                    </p>
                  ) : result ? (
                    <>
                      <h3 className="font-semibold text-base md:text-lg">
                        {heading}
                      </h3>
                      <p className="font--marriweather text-sm md:text-base leading-relaxed">
                        Submit an enquiry and our team will contact you to
                        discuss your event requirements.
                      </p>
                    </>
                  ) : (
                    <p className="font--marriweather text-sm md:text-base leading-relaxed">
                      Select your preferred venue and date to check its
                      availability before submitting an enquiry.
                    </p>
                  )}
                </div>
              </div>
              <button
                className={`${primary} mt-auto`}
                disabled={!!busy || !date}
                type="submit"
              >
                <span className="flex justify-center items-center gap-2">
                  {busy === "check" ? (
                    <LoaderCircle className="animate-spin" size={18} />
                  ) : (
                    <CalendarClock size={18} />
                  )}
                  {busy === "check"
                    ? "Checking availability…"
                    : "Check Availability"}
                </span>
              </button>
            </div>
          </form>
          <form
            onSubmit={submit}
            className="min-w-0 flex flex-col gap-4 border-t border-dashed border-neutral-300 pt-5 md:border-t-0 md:border-l md:pt-0 md:pl-8"
          >
            <div className="md:space-y-1">
              <h2 className="font--dm-serif-display text-xl md:text-2xl text-green-950">
                Submit an Enquiry
              </h2>
              <p className="font--marriweather text-sm md:text-base text-neutral-700 leading-relaxed">
                Tell us a little about your event.
              </p>
            </div>
            <fieldset
              disabled={!!busy || sent}
              className="min-w-0 grid gap-4 text-sm md:text-base"
            >
              <label className="block space-y-1">
                <span>Full Name *</span>
                <input
                  name="name"
                  autoComplete="name"
                  required
                  maxLength={500}
                  className={inputClass}
                  placeholder="Enter your name"
                />
              </label>
              <label className="block space-y-1">
                <span>Contact Number *</span>
                <input
                  name="contact_number"
                  type="tel"
                  autoComplete="tel-national"
                  inputMode="numeric"
                  pattern="[0-9]{10}"
                  maxLength={10}
                  required
                  placeholder="10-digit mobile number"
                  className={inputClass}
                />
              </label>
              <label className="block space-y-1">
                <span>Email (Optional)</span>
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  maxLength={254}
                  className={inputClass}
                  placeholder="Enter email address"
                />
              </label>
              <label className="block space-y-1">
                <span>Event Type *</span>
                <select
                  name="event"
                  required
                  defaultValue=""
                  className={inputClass}
                >
                  <option value="" disabled>
                    Select event type
                  </option>
                  {events.map((event) => (
                    <option key={event}>{event}</option>
                  ))}
                </select>
              </label>
            </fieldset>
            <div
              aria-live="polite"
              className={`flex gap-3 rounded-md p-4 text-base items-start ${submitError ? "bg-red-50 text-red-900" : sent ? "bg-green-50 text-green-900" : "bg-neutral-100 text-neutral-600"}`}
            >
              <EnquiryIcon size={20} className="shrink-0 mt-0.5" />
              <div className="min-w-0 space-y-1 break-words">
                {submitError ? (
                  <div role="alert">
                    <h3 className="font-semibold text-base md:text-lg">
                      Submission Error
                    </h3>
                    <p className="font--marriweather text-sm md:text-base leading-relaxed">
                      {submitError}
                    </p>
                  </div>
                ) : sent ? (
                  <>
                    <h3 className="font-semibold text-base md:text-lg">
                      Enquiry Submitted
                    </h3>
                    <p className="font--marriweather text-sm md:text-base leading-relaxed">
                      Your enquiry has been submitted successfully. Our team
                      will contact you.
                    </p>
                  </>
                ) : result ? (
                  <>
                    <h3 className="font-semibold text-base md:text-lg">
                      {venues[stage]}
                    </h3>
                    <p className="font--marriweather text-sm md:text-base leading-relaxed">
                      Preferred date: {date.split("-").reverse().join("/")}
                    </p>
                  </>
                ) : (
                  <p className="font--marriweather text-sm md:text-base leading-relaxed">
                    Check availability to enable enquiry submission.
                  </p>
                )}
              </div>
            </div>
            <button
              type="submit"
              disabled={!!busy || !result || sent}
              className={`${primary} mt-auto`}
            >
              <span className="flex justify-center items-center gap-2">
                {busy === "submit" ? (
                  <LoaderCircle className="animate-spin" size={18} />
                ) : sent ? (
                  <CheckCircle size={18} />
                ) : (
                  <Send size={18} />
                )}
                {busy === "submit"
                  ? "Submitting…"
                  : sent
                    ? "Enquiry Submitted"
                    : "Submit Enquiry"}
              </span>
            </button>
          </form>
        </div>
        <p className="font--marriweather text-center text-sm leading-relaxed text-neutral-600">
          Submitting an enquiry does not reserve or confirm a booking.
          Availability may change.
        </p>
      </div>
    </section>
  );
}
