import AppError from "./AppError.js";
import mongoose from "mongoose";
import EventDate from "../models/DateModel.js";

// Mongoose 8.4+ propagates the transaction session to model operations.
mongoose.set("transactionAsyncLocalStorage", true);

export const lockBookingDate = async (date) => {
  const normalized = new Date(`${date}T00:00:00.000Z`);
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !Number.isFinite(normalized.getTime()) || normalized.toISOString().slice(0, 10) !== date) {
    throw new AppError("Invalid booking date", 400);
  }
  // Both halls contend on the same unique date document. The write is real,
  // even when availability statuses do not change.
  await EventDate.updateOne({ date: normalized },
    { $inc: { bookingRevision: 1 } }, { upsert: true });
};

class RejectedOperation extends Error {
  constructor(status, body) { super(body.message); this.status = status; this.body = body; }
}

export const bookingTransaction = async (res, operation) => {
  let result;
  // A first-time date upsert can race on the unique date index. Retry only
  // that duplicate key; the driver handles transient transaction errors.
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      result = await mongoose.connection.transaction(async () => {
        let status = 200;
        const notifications = [];
        const reply = {
          status(code) { status = code; return this; },
          json(body) {
            if (status >= 400) throw new RejectedOperation(status, body);
            return { status, body, notifications };
          },
        };
        return operation(reply, (callback) => notifications.push(callback));
      });
      break;
    } catch (error) {
      if (error instanceof RejectedOperation) return res.status(error.status).json(error.body);
      if (error.code === 11000 && error.keyPattern?.date && attempt < 2) continue;
      if (error.code === 11000) return res.status(409).json({ message: "Duplicate booking number or date. Please refresh and try again." });
      throw error;
    }
  }
  for (const notify of result.notifications) {
    void Promise.resolve().then(notify).catch(error => console.error("Notification failed:", error.message));
  }
  return res.status(result.status).json(result.body);
};
