import { dateOnly, hall, invalid } from '../utils/requestValidation.js';
import { getDateRecords, getBufferDefaults } from '../services/availabilityService.js';
import { calculatePublicAvailability } from '../services/publicAvailabilityRules.js';

export async function getPublicAvailability(req, res) {
  const { date, stage } = req.query;
  dateOnly(date);
  hall(stage);
  if (Object.keys(req.query).some(key => !['date', 'stage'].includes(key))) invalid('Unsupported query parameter.');
  const today = new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
  if (date < today) invalid('Please select today or a future date.');
  const [{ events, blocks }, buffers] = await Promise.all([getDateRecords(date), getBufferDefaults()]);
  const result = calculatePublicAvailability({ date, stage, reservations: [...events, ...blocks], buffers });
  res.set('Cache-Control', 'no-store');
  return res.json(result);
}
