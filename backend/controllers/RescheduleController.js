import { assertStaffDate } from "../utils/pastDatePolicy.js";
import Event from '../models/EventModel.js';
import EventDate from '../models/DateModel.js';
import User from '../models/UserModel.js';
import { dateOnly, invalid, objectId, sameBookingDay } from '../utils/requestValidation.js';
import { bookingTransaction, lockBookingDate } from '../utils/bookingTransaction.js';
import { checkEventAvailability, removeBlocksOverlappingEvent, refreshDateBlocks, refreshDateEventStats } from '../services/availabilityService.js';
import { sendEventRescheduleNotification } from '../utils/resendEmailService.js';

const indiaDate = value => new Date(+new Date(value) + 330 * 60000).toISOString().slice(0, 10);
const midnight = date => new Date(`${date}T00:00:00.000Z`);

export const rescheduleEvent = async (req, res) => {
  const { date, original_date, confirmed_blocks = [] } = req.body;
  if (Object.keys(req.body).some(k => !['date', 'original_date', 'confirmed_blocks'].includes(k))) invalid('Invalid rescheduling fields.');
  dateOnly(date, 'new date');
  dateOnly(original_date, 'original date');
  if (!Array.isArray(confirmed_blocks)) invalid('Invalid block confirmation.');
  confirmed_blocks.forEach(id => objectId(id, 'block ID'));
  if (date < indiaDate(Date.now())) invalid('Select today or a future date.');
  if (date === original_date) invalid('Select a different date.');
  return bookingTransaction(res, async (reply, afterCommit) => {
    const event = await Event.findById(req.params.id);
    if (!event) return reply.status(404).json({ message: 'Event not found.' });
    assertStaffDate(req.userRole, event.date);
    if (event.cancelled) return reply.status(409).json({ message: 'Cancelled events cannot be rescheduled.' });
    const staff = await User.findById(req.userId).select('username role blocked deleted');
    if (!staff || staff.blocked || staff.deleted || !['owner', 'supervisor', 'staff'].includes(staff.role)) return reply.status(403).json({ message: 'Permission denied.' });
    if (staff.role === 'staff' && (event.timeline?.[0]?.username !== staff.username || indiaDate(event.createdAt) !== indiaDate(Date.now()))) return reply.status(403).json({ message: 'Staff can only reschedule their own events on the day they were created.' });
    if (event.date !== original_date) return reply.status(409).json({ message: 'The event date has changed. Refresh the event before rescheduling.' });
    sameBookingDay(event.date, event.start_time, event.end_time);
    const shift = +midnight(date) - +midnight(event.date);
    const start_time = new Date(+event.start_time + shift);
    const end_time = new Date(+event.end_time + shift);
    sameBookingDay(date, start_time, end_time);
    for (const day of [event.date, date].sort()) await lockBookingDate(day);
    const availability = await checkEventAvailability({ date, stage: event.stage, start_time, end_time, excludeEventId: event._id });
    if (!availability.available) return reply.status(409).json({ message: availability.message });
    if (availability.blocksToRemove.some(block => !confirmed_blocks.includes(String(block._id)))) return reply.status(409).json({ code: 'BLOCK_REMOVAL_CONFIRMATION_REQUIRED', message: 'Rescheduling requires permanently removing the following incompatible blocks.', blocksToRemove: availability.blocksToRemove });
    await Event.updateOne({ _id: event._id }, { $set: { date, start_time, end_time }, $inc: { reschedule_count: 1 }, $push: { timeline: { username: staff.username, date: new Date(), note: `Event rescheduled from ${original_date} to ${date}` } } }, { runValidators: true });
    await EventDate.updateOne({ date: midnight(original_date) }, { $pull: { events: event._id } });
    await EventDate.updateOne({ date: midnight(date) }, { $addToSet: { events: event._id } });
    await removeBlocksOverlappingEvent({ date });
    for (const day of [original_date, date]) {
      await refreshDateBlocks(day);
      await refreshDateEventStats(day);
    }
    afterCommit(() => sendEventRescheduleNotification({ booking_number: event.booking_number, original_date, date, start_time, end_time }));
    return reply.json({ message: 'Event rescheduled successfully.' });
  });
};
