import 'dotenv/config';
import mongoose from 'mongoose';
import Event from '../models/EventModel.js';
import { toPaise } from '../utils/money.js';
try {
  if (!process.env.PRODUCTION_AUDIT_URI) throw new Error('PRODUCTION_AUDIT_URI missing');
  await mongoose.connect(process.env.PRODUCTION_AUDIT_URI, { autoIndex: false, autoCreate: false });
  const issues = [];
  let count = 0;
  for await (const event of Event.collection.find({}, { projection: { booking_number: 1, payment: 1, addon_charges: 1 } })) {
    count++;
    const problems = [];
    try {
      const p = event.payment;
      if (p.total_amount == null) {
        if (p.remaining_amount != null || p.payment_settled || p.payment_timeline?.length) problems.push("Invalid unfinalized payment state");
      } else {
      const total = toPaise(p.total_amount);
      const remaining = toPaise(p.remaining_amount, 'Balance', true);
      const entries = p.payment_timeline;
      if (!Array.isArray(entries)) throw new Error('Missing payment history');
      
      let sum = 0;
      for (const entry of entries) {
        sum += toPaise(entry.paid_amount, "Payment amount", entry.payment_type === "advance");
        if (!['advance','full','partial','final','discount'].includes(entry.payment_type)) problems.push('Unknown payment type');
      }
      if (total - sum !== remaining) problems.push('Balance does not match payment history');
      if (p.payment_settled !== (remaining === 0)) problems.push('Settlement status mismatch');
      }
    } catch (e) { problems.push(e.message); }
    try {
      const a = event.addon_charges;
      if (a && (a.items?.length || a.total_amount != null)) {
        const total = toPaise(a.total_amount, 'Add-on total', true);
        const sum = (a.items || []).reduce((n, item) => n + toPaise(item.amount, 'Add-on amount'), 0);
        if (total !== sum) problems.push('Add-on total does not match items');
      }
    } catch (e) { problems.push(e.message); }
    if (problems.length) issues.push({ booking_number: event.booking_number, problems });
  }
  console.log(JSON.stringify({ database: mongoose.connection.name, count, issues }, null, 2));
  if (issues.length) process.exitCode = 1;
} catch (e) { console.error(e.message); process.exitCode = 1; }
finally { await mongoose.disconnect(); }
