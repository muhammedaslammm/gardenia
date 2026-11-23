import dayjs from "dayjs";

const getEventMessage = (mainhall_stat, minihall_stat, events) => {
  let message = { text: "", color: "#C79A00", bg: "#fef9c2" };

  if (!mainhall_stat && !minihall_stat) {
    message.text = "Booking not available : Main hall and Mini hall not available on this date.";
    message.color = "#9f0712";
    message.bg = "#ffe2e2";
  } else if (mainhall_stat === 1 && minihall_stat === 1) {
    message.text = "Booking Available : Main hall and Mini hall available on this date";
    message.color = "#016630";
    message.bg = "#dcfce7";
  } else if (events?.length) {
    const existing = events.find((event) => !event.cancelled) || events[0];
    const before = Number(existing.before_buffer_minutes ?? 120);
    const after = Number(existing.after_buffer_minutes ?? 120);

    if (!mainhall_stat && minihall_stat === 3) {
      const time = dayjs(existing.end_time).add(after, "minutes").format("hh:mm a");
      message.text = `Booking Available : Only Mini Hall - after ${time}`;
    } else if (!mainhall_stat && minihall_stat === 2) {
      const time = dayjs(existing.start_time).subtract(before, "minutes").format("hh:mm a");
      message.text = `Booking Available : Only Mini Hall - before ${time}`;
    } else if (mainhall_stat === 2 && minihall_stat === 2) {
      const time = dayjs(existing.start_time).subtract(before, "minutes").format("hh:mm a");
      message.text = `Booking Available : Main Hall or Mini Hall - before ${time}`;
    } else if (mainhall_stat === 3 && minihall_stat === 3) {
      const time = dayjs(existing.end_time).add(after, "minutes").format("hh:mm a");
      message.text = `Booking Available : Main Hall or Mini Hall - after ${time}`;
    }
  }

  return message;
};

export default getEventMessage;
