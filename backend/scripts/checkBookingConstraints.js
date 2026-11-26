import "dotenv/config";
import mongoose from "mongoose";
import Event from "../models/EventModel.js";
import EventDate from "../models/DateModel.js";

// Read-only preflight. Never repairs or deletes existing records.
try {
  if (!process.env.PRODUCTION_AUDIT_URI)
    throw new Error("PRODUCTION_AUDIT_URI is missing");
  await mongoose.connect(process.env.PRODUCTION_AUDIT_URI, {
    autoIndex: false,
    autoCreate: false,
  });
  console.log("Database:", mongoose.connection.name);
  const bookings = await Event.collection
    .find({}, { projection: { booking_number: 1 } })
    .toArray();
  const dates = await EventDate.collection
    .find({}, { projection: { date: 1 } })
    .toArray();
  const inspect = (records, key, normalize) => {
    const groups = new Map();
    const invalid = [];
    for (const record of records) {
      const value = normalize(record[key]);
      if (value === null) {
        invalid.push(String(record._id));
        continue;
      }
      const ids = groups.get(value) || [];
      ids.push(String(record._id));
      groups.set(value, ids);
    }
    return {
      invalid,
      duplicates: [...groups]
        .filter(([, ids]) => ids.length > 1)
        .map(([value, ids]) => ({ value, ids })),
    };
  };
  const bookingReport = inspect(bookings, "booking_number", (v) =>
    typeof v === "number" && Number.isFinite(v) ? v : null,
  );
  const dateReport = inspect(dates, "date", (v) =>
    v instanceof Date && Number.isFinite(v.getTime())
      ? v.toISOString().slice(0, 10)
      : null,
  );
  const nonMidnightDates = dates
    .filter(
      ({ date }) =>
        date instanceof Date &&
        Number.isFinite(date.getTime()) &&
        date.toISOString().slice(11) !== "00:00:00.000Z",
    )
    .map(({ _id }) => String(_id));
  console.log(
    JSON.stringify(
      {
        bookingCount: bookings.length,
        dateCount: dates.length,
        bookingReport,
        dateReport,
        nonMidnightDates,
      },
      null,
      2,
    ),
  );
  if (
    bookingReport.invalid.length ||
    bookingReport.duplicates.length ||
    dateReport.invalid.length ||
    dateReport.duplicates.length ||
    nonMidnightDates.length
  ) {
    console.log(
      "FAIL: review existing records before creating unique indexes.",
    );
    process.exitCode = 1;
  } else console.log("PASS: no duplicate or invalid keys found.");
} catch (error) {
  console.error("Preflight failed:", error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
