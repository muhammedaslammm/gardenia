// Monetary arithmetic uses integer paise; persisted values remain rupees.
export function toPaise(value, label = 'Amount', allowZero = false) {
  const invalid = () => Object.assign(new Error(`${label} must be ${allowZero ? 'non-negative' : 'positive'} with at most two decimal places`), { statusCode: 400 });
  if (!['string', 'number'].includes(typeof value)) throw invalid();
  const text = String(value).trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(text)) throw invalid();
  const [whole, fraction = ''] = text.split('.');
  const paise = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  // Keep sufficient precision for the existing BSON double rupee fields.
  if (!Number.isSafeInteger(paise) || paise > 100_000_000_000_000 || (!allowZero && paise === 0)) throw invalid();
  return paise;
}
export const paymentModes = ['cash', 'bank_transfer', 'upi', 'bank_card'];
export function validateInitialPayment(data, required = false) {
  const reject = message => { throw Object.assign(new Error(message), { statusCode: 400 }); };
  const blank = v => v == null || v === '';
  const paid = blank(data.paid_amount) ? 0 : toPaise(data.paid_amount, 'Paid amount', true);
  if (blank(data.total_amount)) {
    if (required || paid || data.payment_type || data.payment_mode) reject('Enter the agreed total amount first');
    return { total_amount: null, paid_amount: 0, remaining_amount: null, payment_type: null, payment_mode: null };
  }
  const total = toPaise(data.total_amount, 'Total amount');
  if (paid > total) reject('Paid amount cannot exceed total amount');
  if (paid && (!['advance', 'full'].includes(data.payment_type) || !paymentModes.includes(data.payment_mode))) reject('Select payment type and mode');
  if (data.payment_type === 'full' && paid !== total) reject('Full payment must equal total amount');
  return { total_amount: total / 100, paid_amount: paid / 100, payment_type: paid ? (paid === total ? 'full' : 'advance') : null, payment_mode: paid ? data.payment_mode : null, remaining_amount: (total - paid) / 100 };
}
export function initialPayment(data, username) {
  return { total_amount: data.total_amount, remaining_amount: data.remaining_amount,
    payment_settled: data.total_amount != null && data.remaining_amount === 0,
    payment_timeline: data.paid_amount > 0 ? [{ payment_type: data.payment_type, payment_mode: data.payment_mode, paid_amount: data.paid_amount, recorded_by: { username, date: new Date() } }] : [] };
}

// Read both historical and current payment records without changing stored data.
export function getPaymentRecorder(payment) {
  return payment?.recorded_by ?? payment?.timeline?.[0] ?? null;
}
