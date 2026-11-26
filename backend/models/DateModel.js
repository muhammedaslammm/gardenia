import mongoose from "mongoose";

let Schema = new mongoose.Schema({
  date: { type: Date },
  bookingRevision: { type: Number, default: 0 },
  events: { type: [mongoose.Schema.Types.ObjectId], ref: "event" },
  blocks: { type: [mongoose.Schema.Types.ObjectId] },
  mainhall_stat: { type: Number, default: 1 },
  minihall_stat: { type: Number, default: 1 },
  mainhall_block_stat: { type: Number, default: 1 },
  minihall_block_stat: { type: Number, default: 1 },
});

Schema.index({ date: 1 }, { unique: true });

let EventDate = mongoose.model("eventdate", Schema);

export default EventDate;
