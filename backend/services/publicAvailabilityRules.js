// Pure public-facing calculation; no changes to administrative booking rules.
export function calculatePublicAvailability({ date, stage, reservations, buffers, now = Date.now() }) {
  const unavailable = { status: 'unavailable' };
  const midnight = Date.parse(`${date}T00:00:00+05:30`);
  const minute = 60000;
  const noon = midnight + 720 * minute;
  const endOfDay = midnight + 1440 * minute;
  const earliest = Math.max(midnight, Math.ceil(now / minute) * minute);
  // A positive whole-minute window must remain in the permitted session.
  if (earliest + minute >= endOfDay || reservations.length >= 2) return unavailable;
  if (!reservations.length) return { status: 'available' };
  const record = reservations[0];
  const start = Date.parse(record.start_time);
  const end = Date.parse(record.end_time);
  if (!['main_hall', 'mini_hall'].includes(record.stage) || !Number.isFinite(start) || !Number.isFinite(end) || start < midnight || end >= endOfDay || end <= start) return unavailable;
  if (stage === 'main_hall' && record.stage === 'main_hall') return unavailable;
  if (start < noon && end > midnight + 960 * minute) return unavailable;
  const buffer = buffers[record.stage];
  const valid = n => Number.isInteger(n) && n >= 0 && n <= 1440;
  if (!buffer || !valid(buffer.beforeMinutes) || !valid(buffer.afterMinutes)) return unavailable;
  const format = t => { const m = (t - midnight) / minute; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
  if (start < noon) {
    const from = Math.max(noon, Math.ceil((end + buffer.afterMinutes * minute) / minute) * minute, earliest);
    if (from + minute >= endOfDay) return unavailable;
    return { status: 'available', availableFrom: format(from) };
  }
  const until = Math.floor((start - buffer.beforeMinutes * minute) / minute) * minute;
  if (earliest >= noon || earliest + minute > until) return unavailable;
  return { status: 'available', availableUntil: format(until) };
}
