export const indiaToday = () => new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
export const staffPastDate = (role, date) => role === "staff" && Boolean(date) && date < indiaToday();
export const pastDateMessage = "Staff cannot modify bookings or holdings on past dates.";
