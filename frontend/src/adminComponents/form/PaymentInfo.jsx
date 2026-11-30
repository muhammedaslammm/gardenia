import InputLabel from "../InputLabel";

const PaymentInfo = ({ register, errors, watch, required = false }) => {
  const total = watch("total_amount");
  const paid = watch("paid_amount");
  const hasPaid = Number(paid) > 0;
  const valid = (v) => /^\d+(?:\.\d{1,2})?$/.test(v);
  return (
    <section className="grid grid-cols-1 md:grid-cols-[1fr_3fr] gap-4 md:gap-8 py-6 border-b border-neutral-300">
      <div><h2 className="text-lg font-medium">Payment Information</h2><p className="text-sm text-neutral-600 mt-1">Record the agreed amount and initial payment. Leave all payment fields empty if the amount is not finalized.</p></div>
      <div className="space-y-4 min-w-0">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <InputLabel title="Total Amount" error={errors.total_amount} />
          <input
            type="text"
            inputMode="decimal"
            className="w-full min-w-0 border border-neutral-300 bg-white p-2.5 text-sm outline-none focus:border-green-900"
            {...register("total_amount", {
              validate: (v) =>
                (!required && !v && !hasPaid) ||
                (valid(v) && Number(v) > 0) ||
                "Enter a positive total",
            })}
          />
        </div>
        <div>
          <InputLabel title="Amount Paid" error={errors.paid_amount} />
          <input
            type="text"
            inputMode="decimal"
            className="w-full min-w-0 border border-neutral-300 bg-white p-2.5 text-sm outline-none focus:border-green-900"
            {...register("paid_amount", {
              validate: (v) =>
                !v ||
                (valid(v) && Number(v) <= Number(total)) ||
                "Invalid paid amount",
            })}
          />
        </div>
        {hasPaid && (
          <>
            <div>
              <InputLabel
                title="Payment Type *"
                error={errors.payment_type?.message}
              />
              <select
                className="w-full min-w-0 border border-neutral-300 bg-white p-2.5 text-sm outline-none focus:border-green-900"
                {...register("payment_type", {
                  required: hasPaid ? "Select payment type" : false,
                })}
              >
                <option value="">Select type</option>
                <option value="advance">Advance</option>
                <option value="full">Full</option>
              </select>
            </div>
            <div>
              <InputLabel
                title="Payment Mode *"
                error={errors.payment_mode?.message}
              />
              <select
                className="w-full min-w-0 border border-neutral-300 bg-white p-2.5 text-sm outline-none focus:border-green-900"
                {...register("payment_mode", {
                  required: hasPaid ? "Select payment mode" : false,
                })}
              >
                <option value="">Select mode</option>
                {[
                  ["Cash", "cash"],
                  ["Bank Transfer", "bank_transfer"],
                  ["UPI", "upi"],
                  ["Bank Card", "bank_card"],
                ].map(([label, value]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}

      </div>
      </div>
    </section>
  );
};
export default PaymentInfo;
