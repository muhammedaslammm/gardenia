import InputLabel from "../InputLabel";

const PaymentInfo = ({ register, errors, watch, required = false }) => {
  const total = watch("total_amount");
  const paid = watch("paid_amount");
  const hasPaid = Number(paid) > 0;
  const valid = (v) => /^\d+(?:\.\d{1,2})?$/.test(v);
  return (
    <section className="space-y-2">
      <div className="font-medium">
        Payment Information {required ? "" : "(optional)"}
      </div>
      {!required && (
        <p className="text-sm text-neutral-600">
          Leave all payment fields empty if the agreed amount is not finalized.
        </p>
      )}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <InputLabel title="Total Amount" error={errors.total_amount} />
          <input
            type="text"
            inputMode="decimal"
            className="a--input"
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
            className="a--input"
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
                className="a--input"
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
                className="a--input"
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
        <div>
          Remaining Amount:{" "}
          {total
            ? Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(
                Number(total) - Number(paid || 0),
              )
            : "Not finalized"}
        </div>
      </div>
    </section>
  );
};
export default PaymentInfo;
