import Event from "../models/EventModel.js";
import Block from "../models/BlockModal.js";
import EventDate from "../models/DateModel.js";
import BookingSettings from "../models/BookingSettingsModel.js";

const DEFAULT_BUFFER = { beforeMinutes: 120, afterMinutes: 120 };
const MINUTE = 60 * 1000;

const toMillis = (value) => new Date(value).getTime();
const dayPart = (event) => {
  const start = toMillis(event.start_time);
  const end = toMillis(event.end_time);
  const noon = new Date(`${event.date}T12:00:00+05:30`).getTime();
  const fourPm = new Date(`${event.date}T16:00:00+05:30`).getTime();

  // Gardenia does not accept a second booking when the existing event ends after 4 PM.
  if (end > fourPm) return null;
  if (start <= noon && end <= fourPm) return "after";
  if (start >= noon) return "before";
  return null;
};

const getEventWindow = (event) => ({
  start: toMillis(event.start_time) - Number(event.before_buffer_minutes ?? 120) * MINUTE,
  end: toMillis(event.end_time) + Number(event.after_buffer_minutes ?? 120) * MINUTE,
});

const overlaps = (a, b) => a.start < b.end && a.end > b.start;

export const getBufferDefaults = async () => {
  const settings = await BookingSettings.findOne().lean();
  return {
    main_hall: settings?.hallBuffers?.main_hall || DEFAULT_BUFFER,
    mini_hall: settings?.hallBuffers?.mini_hall || DEFAULT_BUFFER,
  };
};

export const getDateRecords = async (date, excludeEventId) => {
  const eventQuery = { date, cancelled: { $ne: true } };
  if (excludeEventId) eventQuery._id = { $ne: excludeEventId };
  const [events, blocks] = await Promise.all([
    Event.find(eventQuery).sort({ start_time: 1 }).lean(),
    Block.find({ date, status: { $ne: "freeze" } }).sort({ start_time: 1 }).lean(),
  ]);
  return { events, blocks };
};

export const getDayEventStats = (events) => {
  if (!events.length) return { mainhall_stat: 1, minihall_stat: 1 };
  if (events.length >= 2) return { mainhall_stat: 0, minihall_stat: 0 };

  const first = events[0];
  const direction = dayPart(first);
  if (!direction) return { mainhall_stat: 0, minihall_stat: 0 };
  const value = direction === "after" ? 3 : 2;

  if (first.stage === "main_hall") {
    return { mainhall_stat: 0, minihall_stat: value };
  }
  return { mainhall_stat: value, minihall_stat: value };
};

export const checkEventAvailability = async ({
  date,
  stage,
  start_time,
  end_time,
  before_buffer_minutes = 120,
  after_buffer_minutes = 120,
  excludeEventId,
}) => {
  if (!["main_hall", "mini_hall"].includes(stage)) {
    return { available: false, message: "The selected event space is not supported for event bookings yet." };
  }

  const start = toMillis(start_time);
  const end = toMillis(end_time);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
    return { available: false, message: "Please provide a valid event start and end time." };
  }

  const { events, blocks } = await getDateRecords(date, excludeEventId);
  const candidate = {
    start: start - Number(before_buffer_minutes) * MINUTE,
    end: end + Number(after_buffer_minutes) * MINUTE,
  };

  if (events.length >= 2) {
    return { available: false, message: "Event Creation Failed : Maximum two bookings are allowed on this date." };
  }

  if (stage === "main_hall" && events.some((event) => event.stage === "main_hall")) {
    return { available: false, message: "Event Creation Failed : Main Hall is already booked on this date." };
  }

  if (events.length === 1) {
    const existing = events[0];
    const direction = dayPart(existing);
    if (!direction) {
      return { available: false, message: "Event Creation Failed : No second booking is permitted for this event's time window." };
    }
    const existingWindow = getEventWindow(existing);
    const fits = direction === "after"
      ? candidate.start >= existingWindow.end
      : candidate.end <= existingWindow.start;
    if (!fits) {
      const boundary = direction === "after" ? "after" : "before";
      return { available: false, message: `Event Creation Failed : The second booking must be ${boundary} the existing event, including both booking buffers.` };
    }
  } else {
    const eventOverlap = events.find((event) => overlaps(candidate, getEventWindow(event)));
    if (eventOverlap) {
      return { available: false, message: "Event Creation Failed : The selected time overlaps an existing event's occupied period." };
    }
  }

  const blockOverlap = blocks.find((block) => {
    const blockWindow = {
      start: toMillis(block.start_time) - Number(block.before_buffer_minutes ?? 120) * MINUTE,
      end: toMillis(block.end_time) + Number(block.after_buffer_minutes ?? 120) * MINUTE,
    };
    return overlaps(candidate, blockWindow);
  });
  if (blockOverlap) {
    return { available: false, message: "Event Creation Failed : The selected time overlaps an active blocked time slot, including its buffer." };
  }

  return { available: true, stats: getDayEventStats([...events, { date, stage, start_time, end_time }]) };
};

export const refreshDateBlocks = async (date) => {
  const [events, blocks] = await Promise.all([
    Event.find({ date, cancelled: { $ne: true } }).lean(),
    Block.find({ date }).lean(),
  ]);

  const updates = blocks.map((block) => {
    const blockWindow = {
      start: toMillis(block.start_time) - Number(block.before_buffer_minutes ?? 120) * MINUTE,
      end: toMillis(block.end_time) + Number(block.after_buffer_minutes ?? 120) * MINUTE,
    };
    const shouldFreeze = events.some((event) => overlaps(blockWindow, getEventWindow(event)));
    const nextStatus = shouldFreeze ? "freeze" : "active";
    if (block.status !== nextStatus) {
      return Block.updateOne({ _id: block._id }, { $set: { status: nextStatus } });
    }
    return null;
  }).filter(Boolean);

  if (updates.length) await Promise.all(updates);
};

export const refreshDateEventStats = async (date) => {
  const [events, activeBlocks] = await Promise.all([
    Event.find({ date, cancelled: { $ne: true } }).sort({ start_time: 1 }).lean(),
    Block.find({ date, status: { $ne: "freeze" } }).select("_id"),
  ]);
  const eventStats = getDayEventStats(events);
  const blockStats = activeBlocks.length
    ? { mainhall_block_stat: 0, minihall_block_stat: 0 }
    : {
        mainhall_block_stat: eventStats.mainhall_stat,
        minihall_block_stat: eventStats.minihall_stat,
      };
  const stats = { ...eventStats, ...blockStats };
  await EventDate.updateOne(
    { date: { $gte: new Date(`${date}T00:00:00.000Z`), $lte: new Date(`${date}T23:59:59.999Z`) } },
    { $set: stats },
  );
  return stats;
};

export const getOccupiedEventWindow = getEventWindow;
export const intervalsOverlap = overlaps;
