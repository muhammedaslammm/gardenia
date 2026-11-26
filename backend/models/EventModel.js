import mongoose from "mongoose";

const Schema = new mongoose.Schema(
  {
    booking_number: { type: Number },
    date: { type: String },
    stage: { type: String, enum: ["main_hall", "mini_hall", "outdoor_space"] },
    event: { type: String },
    start_time: { type: Date },
    end_time: { type: Date },
    // Snapshot of the buffer durations applied when this booking was created.
    before_buffer_minutes: {
      type: Number,
      required: true,
      min: 0,
      max: 1440,
      default: 120,
    },
    after_buffer_minutes: {
      type: Number,
      required: true,
      min: 0,
      max: 1440,
      default: 120,
    },
    event_name: { type: String },
    contact_details: {
      booker_name: { type: String },
      address: { type: String },
      phone_number_1: { type: Number },
      phone_number_2: { type: Number },
    },
    payment: {
      _id: false,
      total_amount: Number,
      remaining_amount: Number,
      payment_timeline: [
        {
          payment_type: {
            type: String,
            enum: ["advance", "partial", "discount", "final", "full"],
          },
          payment_mode: {
            type: String,
            enum: ["cash", "bank_transfer", "upi", "bank_card"],
          },
          paid_amount: { type: Number },
          recorded_by: {
            type: new mongoose.Schema({ username: String, date: Date }, { _id: false }),
            default: undefined,
          },
          // Legacy payments only. Do not initialize this array on new entries.
          timeline: {
            type: [{ username: String, date: Date, note: String }],
            default: undefined,
          },
        },
      ],
      payment_settled: { type: Boolean, default: false },
    },
    addon_charges: {
      total_amount: Number,
      remaining_amount: Number,
      items: [{ charge_name: String, amount: Number, _id: false }],
      payment_summary: [{ username: String, paid_amount: Number }],
    },
    timeline: [
      {
        _id: false,
        username: String,
        date: Date,
        note: String,
      },
    ],
    cancelled: { type: Boolean, default: false },
    restricted: { type: Boolean, default: true },
  },
  { strict: true, timestamps: true },
);

Schema.index({ booking_number: 1 }, { unique: true });

const Event = mongoose.model.event || mongoose.model("event", Schema);

export default Event;
