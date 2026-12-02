import AppError from "./AppError.js";
export const invalid = (message) => {
  throw new AppError(message, 400);
};
export const objectId = (value, field = "id") => {
  if (typeof value !== "string" || !/^[a-f\d]{24}$/i.test(value))
    invalid(`Invalid ${field}.`);
};
export const bodyObject = (req, _res, next) => {
  if (!req.body || typeof req.body !== "object" || Array.isArray(req.body))
    invalid("Request body must be a JSON object.");
  next();
};
export const pick = (body, fields) =>
  Object.fromEntries(
    fields.filter((k) => Object.hasOwn(body, k)).map((k) => [k, body[k]]),
  );
export const text = (value, field, optional = false, max = 500) => {
  if (optional && (value === undefined || value === "")) return;
  if (typeof value !== "string" || !value.trim() || value.length > max)
    invalid(`Invalid ${field}.`);
};
export const dateOnly = (value, field = "date") => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    invalid(`Invalid ${field}.`);
  const d = new Date(`${value}T00:00:00Z`);
  if (!Number.isFinite(+d) || d.toISOString().slice(0, 10) !== value)
    invalid(`Invalid ${field}.`);
};
export const timestamp = (value, field) => {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(
      value,
    ) ||
    !Number.isFinite(Date.parse(value))
  )
    invalid(`Invalid ${field}.`);
  dateOnly(value.slice(0, 10), field);
};
export const monthYear = ({ month, year }) => {
  if (
    typeof month !== "string" ||
    !/^\d{1,2}$/.test(month) ||
    +month < 1 ||
    +month > 12 ||
    typeof year !== "string" ||
    !/^\d{4}$/.test(year) ||
    +year < 1000
  )
    invalid("Invalid month or year.");
};
export const dateRange = ({ start_date, end_date }) => {
  dateOnly(start_date, "start date");
  dateOnly(end_date, "end date");
  if (start_date > end_date) invalid("Start date must not be after end date.");
};
export const phone = (value, field, optional = false) => {
  if (optional && (value === undefined || value === "" || value === null))
    return;
  if (
    !["string", "number"].includes(typeof value) ||
    !/^\d{10}$/.test(String(value))
  )
    invalid(`Invalid ${field}.`);
};
export const email = (value, field, optional = false) => {
  if (optional && (value === undefined || value === "")) return;
  text(value, field, false, 254);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) invalid(`Invalid ${field}.`);
};
export const hall = (value) => {
  if (!["main_hall", "mini_hall"].includes(value)) invalid("Invalid hall.");
};
export const literalRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export const bookingFields = [
  "booking_number",
  "date",
  "stage",
  "event",
  "event_name",
  "start_time",
  "end_time",
  "booker_name",
  "address",
  "phone_number_1",
  "phone_number_2",
  "confirm_block_removal",
];
export const validateBooking = (b, partial = false) => {
  const check = (k, fn) => {
    if (!partial || Object.hasOwn(b, k)) fn(b[k], k);
  };
  check("date", dateOnly);
  check("stage", hall);
  for (const k of ["event", "event_name", "booker_name"]) check(k, text);
  check("address", text);
  check("phone_number_1", phone);
  check("phone_number_2", (v, k) => phone(v, k, true));
  check("booking_number", (v) => {
    if (
      !["number", "string"].includes(typeof v) ||
      !/^\d+$/.test(String(v)) ||
      !Number.isSafeInteger(Number(v)) ||
      Number(v) <= 0
    )
      invalid("Invalid booking number.");
  });
  for (const k of ["start_time", "end_time"]) check(k, timestamp);
  if (
    Object.hasOwn(b, "confirm_block_removal") &&
    typeof b.confirm_block_removal !== "boolean"
  )
    invalid("Invalid block removal confirmation.");
};
export const sameBookingDay = (date, start, end) => {
  const localDate = (v) =>
    new Date(+new Date(v) + 330 * 60000).toISOString().slice(0, 10);
  if (
    localDate(start) !== date ||
    localDate(end) !== date ||
    +new Date(end) <= +new Date(start)
  )
    invalid("Booking times must be on the selected date and end after start.");
};
