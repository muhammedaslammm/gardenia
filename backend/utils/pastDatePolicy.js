import AppError from "./AppError.js";
export const indiaDay = (value = Date.now()) => new Date(+new Date(value) + 330 * 60000).toISOString().slice(0, 10);
export function assertStaffDate(role, date) {
  if (role === "staff" && date < indiaDay()) throw new AppError("Staff cannot modify bookings or holdings on past dates.", 403);
}
