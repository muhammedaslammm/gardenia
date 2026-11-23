import {
  getBufferDefaults,
  getDateRecords,
  getOccupiedEventWindow,
  intervalsOverlap,
} from "../services/availabilityService.js";

const getBlockStat = async (date, stage, start_time, end_time) => {
  if (!["main_hall", "mini_hall"].includes(stage)) {
    return { message: "Failed : The selected space cannot be blocked." };
  }

  const start = new Date(start_time).getTime();
  const end = new Date(end_time).getTime();
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
    return { message: "Failed : Please provide a valid blocked time range." };
  }

  const defaults = await getBufferDefaults();
  const blockBuffer = defaults[stage] || { beforeMinutes: 120, afterMinutes: 120 };
  const candidateWindow = {
    start: start - blockBuffer.beforeMinutes * 60000,
    end: end + blockBuffer.afterMinutes * 60000,
  };
  const { events, blocks } = await getDateRecords(date);

  const eventOverlap = events.find((event) =>
    intervalsOverlap(candidateWindow, getOccupiedEventWindow(event)),
  );
  if (eventOverlap) {
    return { message: "Failed : Time slot overlaps an existing event's occupied period." };
  }

  const blockOverlap = blocks.find((block) => {
    const existingWindow = {
      start: new Date(block.start_time).getTime() - Number(block.before_buffer_minutes ?? 120) * 60000,
      end: new Date(block.end_time).getTime() + Number(block.after_buffer_minutes ?? 120) * 60000,
    };
    return intervalsOverlap(candidateWindow, existingWindow);
  });
  if (blockOverlap) {
    return { message: "Failed : Time slot overlaps an existing active block." };
  }

  if (stage === "main_hall" && blocks.some((block) => block.stage === "main_hall")) {
    return { message: "Failed : Main hall already has a block on this date." };
  }

  if (events.length || blocks.length) {
    return { mainhall_block_stat: 0, minihall_block_stat: 0 };
  }

  const noon = new Date(`${date}T12:00:00+05:30`).getTime();
  const fourPm = new Date(`${date}T16:00:00+05:30`).getTime();
  if (end <= fourPm) {
    return stage === "main_hall"
      ? { mainhall_block_stat: 0, minihall_block_stat: 3 }
      : { mainhall_block_stat: 3, minihall_block_stat: 3 };
  }
  if (start >= noon) {
    return stage === "main_hall"
      ? { mainhall_block_stat: 0, minihall_block_stat: 2 }
      : { mainhall_block_stat: 2, minihall_block_stat: 2 };
  }
  return { mainhall_block_stat: 0, minihall_block_stat: 0 };
};

export default getBlockStat;
