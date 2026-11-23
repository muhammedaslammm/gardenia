import mongoose from "mongoose";

const hallBufferSchema = new mongoose.Schema(
  {
    beforeMinutes: { type: Number, required: true, min: 0, max: 1440, default: 120 },
    afterMinutes: { type: Number, required: true, min: 0, max: 1440, default: 120 },
  },
  { _id: false },
);

const bookingSettingsSchema = new mongoose.Schema(
  {
    hallBuffers: {
      main_hall: { type: hallBufferSchema, default: () => ({}) },
      mini_hall: { type: hallBufferSchema, default: () => ({}) },
    },
  },
  { timestamps: true },
);

const BookingSettings = mongoose.model("booking_settings", bookingSettingsSchema);
export default BookingSettings;
