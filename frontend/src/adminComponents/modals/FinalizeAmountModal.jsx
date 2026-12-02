import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { Spinner, Warning, X } from "phosphor-react";
import { toast } from "sonner";
import InputLabel from "../InputLabel";
import { apiRequest } from "../../utils/api";

export default function FinalizeAmountModal({ eventId, handleMode, refetch }) {
  const { register, watch, handleSubmit, formState: { errors } } = useForm({
    defaultValues: { total_amount: "", paid_amount: "", payment_type: "", payment_mode: "" },
  });
  const total = watch("total_amount");
  const paid = watch("paid_amount");
  const hasPaid = Number(paid) > 0;
  const valid = (v) => /^\d+(?:\.\d{1,2})?$/.test(v);
  const busy = useRef(false);
  const [loading, setLoading] = useState(false);
  const submit = async (values) => {
    if (busy.current) return;
    if (!Number(values.paid_amount)) {
      values.payment_type = "";
      values.payment_mode = "";
    }
    busy.current = true;
    setLoading(true);
    try {
      await apiRequest(`/api/events/${eventId}/finalize-amount`, { method: "POST", body: values });
      toast.success("Amount finalized");
      handleMode(null);
      refetch();
    } catch (e) {
      toast.error(e.message);
    } finally {
      busy.current = false;
      setLoading(false);
    }
  };

  return (
    <div className="w-[40rem] max-w-[95vw] max-h-[90vh] overflow-y-auto bg-white py-4 px-6 mb-[2rem] font--inter-tight">
      <div className="flex justify-between items-center">
        <div className="text-[1.6rem] font-medium font--dm-serif-display">Finalize Event Amount</div>
        <button type="button" aria-label="Close" disabled={loading} onClick={() => { if (!busy.current) handleMode(null); }}>
          <X className="w-[1.3rem] h-[1.3rem] text-red-700 cursor-pointer" />
        </button>
      </div>
      <div className="space-y-6">
        <div>Enter the agreed event amount and any payment received.</div>
        <form className="flex flex-col gap-6" onSubmit={handleSubmit(submit)}>
          <fieldset disabled={loading} className="min-w-0">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <InputLabel title="Total Amount" error={errors.total_amount} />
          <input
            type="text"
            inputMode="decimal"
            className="modal--input w-full min-w-0"
            {...register("total_amount", {
              validate: (v) =>
                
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
            className="modal--input w-full min-w-0"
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
                className="modal--input w-full min-w-0"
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
                className="modal--input w-full min-w-0"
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
          </fieldset>
          <div className="flex items-start gap-3 border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
            <Warning size={20} className="shrink-0" aria-hidden="true" />
            <div>
              <div className="font-semibold">This action cannot be undone.</div>
              <p>Once finalized, the agreed amount cannot be edited later. Please verify the amount and payment details before proceeding.</p>
            </div>
          </div>
          <div className="flex gap-3 mt-2">
            <button type="button" disabled={loading} className="border border-neutral-400 px-4 py-2 cursor-pointer disabled:opacity-80" onClick={() => { if (!busy.current) handleMode(null); }}>Cancel</button>
            <button type="submit" disabled={loading} className="flex-1 bg-green-900 text-white font-semibold py-2 hover:bg-green-800 transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-80">
              {loading ? <span className="flex justify-center items-center gap-2">Finalizing Amount <Spinner className="animate-spin w-[1.5rem] h-[1.5rem]" /></span> : "Finalize Amount"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
