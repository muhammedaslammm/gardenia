import { apiRequest } from "../../utils/api";
import { useRef } from "react";
import { toast } from "sonner";
import { Spinner, Warning, X } from "phosphor-react";
import ModalLabel from "./ModalLabel";
import { useForm } from "react-hook-form";
import { useState } from "react";

const DiscountModal = ({ handleMode, eventId, remainingAmount, refetch }) => {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({ defaultValues: { paid_amount: "", payment_type: "discount" } });

  let [loading, setLoading] = useState(false);
  const busy = useRef(false);


  const submitDiscount = async (values) => {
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
        }
      );
      
      reset();
      handleMode(null);
      refetch();
    } catch (error) {
      toast.error(error.message);
      console.log("discount creation failure:", error.message);
    } finally { busy.current = false; setLoading(false); }
  };

  return (
    <div className="w-[40rem] max-w-[95vw] max-h-[90vh] overflow-y-auto bg-white py-4 px-6 mb-[2rem] font--inter-tight">
      <div className="flex justify-between items-center">
        <div className="text-[1.6rem] font-medium font--dm-serif-display">Add Discount</div>
        <button type="button" aria-label="Close" disabled={loading} onClick={() => { if (!busy.current) handleMode(null); }}>
          <X className="w-[1.3rem] h-[1.3rem] text-red-700 cursor-pointer" />
        </button>
      </div>
      <div className="space-y-6">
        <div>Enter the discount to deduct from the outstanding amount.</div>
        <form className="flex flex-col gap-6" onSubmit={handleSubmit(submitDiscount)}>
          <fieldset disabled={loading} className="min-w-0 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="w-full space-y-1">
            <div>Remaining Amount</div>
            <div className="bg-yellow-50 border p-2">
              {Intl.NumberFormat("en-IN").format(remainingAmount)}
            </div>
          </div>
          <div className="w-full space-y-1">
            <ModalLabel title="Discount Amount" error={errors.paid_amount} />
            <input
              type="text" inputMode="decimal"
              className="modal--input w-full"
              {...register("paid_amount", {
                required: true,
                validate: (v) => /^\d+(?:\.\d{1,2})?$/.test(v) && Number(v)>0 && Number(v) <= Number(remainingAmount),
              })}
            />
          </div>
        </div>
          </fieldset>
          <div className="flex items-start gap-3 border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          <Warning size={20} className="shrink-0" aria-hidden="true" />
          <div><div className="font-semibold">This action cannot be undone.</div><p>Once recorded, this discount cannot be edited or deleted. Please verify the discount amount before proceeding.</p></div>
        </div>
          <div className="flex gap-3 mt-2">
          <button type="button" disabled={loading} className="border border-neutral-400 px-4 py-2 cursor-pointer disabled:opacity-80" onClick={() => { if (!busy.current) handleMode(null); }}>Cancel</button>
          <button type="submit"  disabled={loading} className="flex-1 bg-green-900 text-white font-semibold py-2 hover:bg-green-800 transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-80">
            {loading ? <span className="flex justify-center items-center gap-2">Recording Discount <Spinner className="animate-spin w-[1.5rem] h-[1.5rem]" /></span> : "Add Discount"}
          </button>
        </div>
        </form>
      </div>
    </div>
  );
};

export default DiscountModal;
