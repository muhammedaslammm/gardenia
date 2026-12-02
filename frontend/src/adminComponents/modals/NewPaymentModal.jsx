import { apiRequest } from "../../utils/api";
import { useRef } from "react";
import { toast } from "sonner";
import { Spinner, Warning, X } from "phosphor-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import ModalLabel from "./ModalLabel";

const NewPaymentModal = ({ handleMode, remainingAmount, eventId, refetch }) => {

  let [preview, setPreview] = useState(remainingAmount);
  let [loading, setLoading] = useState(false);
  const busy = useRef(false);
  let {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: { payment_type: "", paid_amount: "", payment_mode: "" },
  });

  const handlePreview = (value) => {
    setPreview(remainingAmount - value);
  };

  const submitPayment = async (values) => {
    if (busy.current) return;
    busy.current = true;
    try {
      setLoading(true);
      const result = await apiRequest(
        `/api/events/${eventId}/payments`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(values),
          credentials: "include",
        },
      );
      
      reset();
      handleMode(null);
      refetch();
    } catch (error) {
      toast.error(error.message);
      console.log("new payment add error:", error.message);
    } finally { busy.current = false; setLoading(false); }
  };

  return (
    <div className="w-[40rem] max-w-[95vw] max-h-[90vh] overflow-y-auto bg-white py-4 px-6 mb-[2rem] font--inter-tight">
      <div className="flex justify-between items-center">
        <div className="text-[1.6rem] font-medium font--dm-serif-display">Add New Payment</div>
        <button type="button" aria-label="Close" disabled={loading} onClick={() => { if (!busy.current) handleMode(null); }}>
          <X className="w-[1.3rem] h-[1.3rem] text-red-700 cursor-pointer" />
        </button>
      </div>
      <div className="space-y-6">
        <div>Enter the payment received for this event.</div>
        <form className="flex flex-col gap-6" onSubmit={handleSubmit(submitPayment)}>
          <fieldset disabled={loading} className="min-w-0 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="w-full flex flex-col gap-1">
            <ModalLabel title="Payment Type" error={errors?.payment_type} />
            <select
              name=""
              id=""
              className="modal--input"
              {...register("payment_type", { required: true })}
            >
              <option value="" disabled>
                Select Payment Type
              </option>
              <option value="partial">Partial</option>
              <option value="final">Final</option>
            </select>
          </div>
          <div className="w-full flex flex-col gap-1">
            <ModalLabel title="Paid Amount" error={errors?.paid_amount} />
            <input
              type="text" inputMode="decimal"
              className="modal--input"
              {...register("paid_amount", {
                required: true,
                onChange: (e) => handlePreview(e.target.value),
                validate: (v) => /^\d+(?:\.\d{1,2})?$/.test(v) && Number(v)>0 && Number(v) <= remainingAmount,
              })}
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="flex flex-col gap-1">
            <ModalLabel title="Payment Mode" error={errors?.payment_mode} />
            <select
              className="modal--input"
              {...register("payment_mode", { required: true })}
            >
              <option value="" disabled>
                Select Payment Mode
              </option>
              {[
                ["Cash", "cash"],
                ["Bank Transfer", "bank_transfer"],
                ["UPI", "upi"],
                ["Bank Card", "bank_card"],
              ].map(([key, value]) => (
                <option key={value} value={value}>{key}</option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1 overflow-hidden">
            <label htmlFor="">Remaining Amount</label>
            <div className="p-2 bg-green-100">
              {Intl.NumberFormat("en-IN").format(preview)}
            </div>
          </div>
        </div>
          </fieldset>
          <div className="flex items-start gap-3 border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          <Warning size={20} className="shrink-0" aria-hidden="true" />
          <div><div className="font-semibold">This action cannot be undone.</div><p>Once recorded, this payment cannot be edited or deleted. Please verify the payment details before proceeding.</p></div>
        </div>
          <div className="flex gap-3 mt-2">
          <button type="button" disabled={loading} className="border border-neutral-400 px-4 py-2 cursor-pointer disabled:opacity-80" onClick={() => { if (!busy.current) handleMode(null); }}>Cancel</button>
          <button type="submit"  disabled={loading} className="flex-1 bg-green-900 text-white font-semibold py-2 hover:bg-green-800 transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-80">
            {loading ? <span className="flex justify-center items-center gap-2">Recording Payment <Spinner className="animate-spin w-[1.5rem] h-[1.5rem]" /></span> : "Submit Payment"}
          </button>
        </div>
        </form>
      </div>
    </div>
  );
};

export default NewPaymentModal;
