import Event from "../models/EventModel.js";
import Block from "../models/BlockModal.js";
import EventDate from "../models/DateModel.js";
import BookingSettings from "../models/BookingSettingsModel.js";

const DEFAULT_BUFFER = { beforeMinutes: 120, afterMinutes: 120 };
const MINUTE = 60 * 1000;

const toMillis = (value) => new Date(value).getTime();
const dayPart = (event) => {
  const { start } = event.window || getEventWindow(event);

  const actualStart = toMillis(event.start_time);
  const actualEnd = toMillis(event.end_time);

  const noon = new Date(`${event.date}T12:00:00+05:30`).getTime();
  const fourPm = new Date(`${event.date}T16:00:00+05:30`).getTime();

  if (actualStart < noon && actualEnd > fourPm) return null;

  return start < noon ? "after" : "before";
};

const getEventWindow = (event) => ({
  start:
    toMillis(event.start_time) -
    Number(event.before_buffer_minutes ?? 120) * MINUTE,
  end:
    toMillis(event.end_time) +
    Number(event.after_buffer_minutes ?? 120) * MINUTE,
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
  const events = await Event.find(eventQuery).sort({ start_time: 1 }).lean();
  const blocks = await Block.find({ date }).sort({ start_time: 1 }).lean();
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

const asBlock = (block) => ({
  ...block,
  window: getOccupiedBlockWindow(block),
});
const windowOf = (record) => record.window || getEventWindow(record);
const compatible = (a, b) => {
  if (a.stage === "main_hall" && b.stage === "main_hall") return false;
  const first = dayPart(a),
    second = dayPart(b);
  if (!first || !second || first === second) return false;
  return first === "after"
    ? windowOf(a).end <= windowOf(b).start
    : windowOf(b).end <= windowOf(a).start;
};
const conflictingBlocks = (events, blocks) =>
  blocks.filter(
    (block) =>
      events.length >= 2 ||
      events.some((event) => !compatible(event, asBlock(block))),
  );
export const getDateStats = (events, blocks) => {
  const booking = getDayEventStats(events);
  const holding = getDayEventStats([...events, ...blocks.map(asBlock)]);
  return {
    ...booking,
    mainhall_block_stat: holding.mainhall_stat,
    minihall_block_stat: holding.minihall_stat,
  };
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
    return {
      available: false,
      message:
        "The selected event space is not supported for event bookings yet.",
    };
  }

  const start = toMillis(start_time);
  const end = toMillis(end_time);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
    return {
      available: false,
      message: "Please provide a valid event start and end time.",
    };
  }

  const { events, blocks } = await getDateRecords(date, excludeEventId);
  const candidate = {
    start: start - Number(before_buffer_minutes) * MINUTE,
    end: end + Number(after_buffer_minutes) * MINUTE,
  };

  if (events.length >= 2) {
    return {
      available: false,
      message:
        "Event Creation Failed : Maximum two bookings are allowed on this date.",
    };
  }

  if (
    stage === "main_hall" &&
    events.some((event) => event.stage === "main_hall")
  ) {
    return {
      available: false,
      message:
        "Event Creation Failed : Main Hall is already booked on this date.",
    };
  }

  const proposed = {
    date,
    stage,
    start_time,
    end_time,
    window: candidate,
  };
  if (events.some((existing) => !compatible(existing, proposed))) {
    return {
      available: false,
      message:
        "Booking failed. The requested time, including buffers, conflicts with an existing booking.",
    };
  }
  const blocksToRemove = conflictingBlocks([...events, proposed], blocks);

  return {
    available: true,
    requiresBlockConfirmation: blocksToRemove.length > 0,
    blocksToRemove: blocksToRemove.map((block) => ({
      _id: block._id,
      stage: block.stage,
      requester_name: block.requester_name,
      start_time: block.start_time,
      end_time: block.end_time,
    })),
    stats: getDayEventStats([...events, proposed]),
  };
};

export const getOccupiedBlockWindow = (block) => ({
  // A block reserves only its explicitly requested time slot; it has no buffers.
  start: toMillis(block.start_time),
  end: toMillis(block.end_time),
});

export const checkBlockAvailability = async ({
  date,
  stage,
  start_time,
  end_time,
}) => {
  if (!["main_hall", "mini_hall"].includes(stage)) {
    return {
      available: false,
      message: "The selected space cannot be blocked.",
    };
  }

  const start = toMillis(start_time);
  const end = toMillis(end_time);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
    return {
      available: false,
      message: "Please provide a valid blocked time range.",
    };
  }

  // Blocks reserve only the requested slot; booking buffer settings do not apply.
  const candidate = { start, end };
  const { events, blocks } = await getDateRecords(date);

  const reservations = [...events, ...blocks.map(asBlock)];
  const proposed = {
    date,
    stage,
    start_time,
    end_time,
    window: candidate,
  };
  if (
    reservations.length >= 2 ||
    reservations.some((existing) => !compatible(existing, proposed))
  ) {
    return {
      available: false,
      message:
        "No compatible holding window is available for this hall and time.",
    };
  }

  return { available: true };
};

export const removeBlocksOverlappingEvent = async (event) => {
  const { events, blocks } = await getDateRecords(event.date);
  const conflictingIds = conflictingBlocks(events, blocks).map(
    (block) => block._id,
  );

  if (!conflictingIds.length) return [];

  await Block.deleteMany({ _id: { $in: conflictingIds } });
  await EventDate.updateOne(
    {
      date: {
        $gte: new Date(`${event.date}T00:00:00.000Z`),
        $lte: new Date(`${event.date}T23:59:59.999Z`),
      },
    },
    { $pull: { blocks: { $in: conflictingIds } } },
  );
  return conflictingIds;
};

export const refreshDateBlocks = async (date) => {
  const { events, blocks } = await getDateRecords(date);
  for (const block of blocks) {
    const shouldFreeze = events.some((event) =>
      overlaps(getOccupiedBlockWindow(block), getEventWindow(event)),
    );
    const nextStatus = shouldFreeze ? "freeze" : "active";
    if (block.status !== nextStatus) {
      await Block.updateOne(
        { _id: block._id },
        { $set: { status: nextStatus } },
      );
    }
  }
};

export const refreshDateEventStats = async (date) => {
  const { events, blocks } = await getDateRecords(date);
  const stats = getDateStats(events, blocks);
  await EventDate.updateOne(
    {
      date: {
        $gte: new Date(`${date}T00:00:00.000Z`),
        $lte: new Date(`${date}T23:59:59.999Z`),
      },
    },
    { $set: stats },
  );
  return stats;
};

export const getOccupiedEventWindow = getEventWindow;
export const intervalsOverlap = overlaps;
