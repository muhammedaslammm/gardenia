import { indiaDay } from './pastDatePolicy.js';
import AppError from './AppError.js';

export function canEditEvent(event, role, userId, now = Date.now()) {
  if (!event || event.cancelled) return false;
  if (['owner', 'supervisor'].includes(role)) return true;
  if (role !== 'staff' || !userId || !event.created_by || !event.createdAt || !event.date) return false;
  if (String(event.created_by) !== String(userId) || !Number.isFinite(+new Date(event.createdAt))) return false;
  const today = indiaDay(now);
  return event.date >= today && indiaDay(event.createdAt) === today;
}

export function assertEventEdit(event, role, userId) {
  if (!canEditEvent(event, role, userId)) throw new AppError('Staff can only edit their own events on the day they were created (IST).', 403);
}
