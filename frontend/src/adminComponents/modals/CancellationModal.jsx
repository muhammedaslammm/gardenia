import { apiRequest } from "../../utils/api";
import { Spinner, Warning, X } from "phosphor-react";
import { useState, useRef } from "react";
import { toast } from "sonner";

const CancellationModal = ({
  eventId,
  handleMode,
  payment_timeline,
  refetch,
}) => {
  const paidPaise = Math.max(
    0,
    (payment_timeline || []).reduce(
      (sum, p) =>
        sum +
        (p.payment_type === "discount" ? 0 : Math.round(p.paid_amount * 100)),
      0,
    ),
  );
  const [refundAmount, setRefundAmount] = useState("");
  const [reasonNote, setReasonNote] = useState("");
  const [amountError, setAmountError] = useState("");
  const [loading, setLoading] = useState(false);
  const submitting = useRef(false);
  const close = () => {
    if (!submitting.current) handleMode(null);
  };
  const cancelEvent = async (e) => {
    e.preventDefault();
    if (submitting.current) return;
    if (
      !/^\d+(?:\.\d{0,2})?$/.test(refundAmount) ||
      !Number.isFinite(Number(refundAmount)) ||
      Math.round(Number(refundAmount) * 100) > paidPaise
    ) {
      setAmountError(
        "Enter a valid refund amount between zero and the amount paid.",
      );
      return;
    }
    submitting.current = true;
    setLoading(true);
    try {
      const result = await apiRequest(`/api/events/${eventId}/cancel`, {
        method: "PATCH",
        body: { refundAmount, reasonNote: reasonNote.trim() },
      });
      toast.success(result.message || "Event cancelled.");
      refetch();
      handleMode(null);
    } catch (error) {
      toast.error(error.message || "Cancellation failed.");
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  };
  return (
    <div className="w-[40rem] max-w-[95vw] max-h-[90vh] overflow-y-auto bg-white py-4 px-6 mb-[2rem] font--inter-tight">
      <div className="flex justify-between items-center">
        <div className="text-[1.6rem] font-medium font--dm-serif-display">
          Cancel this event
        </div>
        <button
          type="button"
          aria-label="Close"
          disabled={loading}
          onClick={close}
        >
          <X className="w-[1.3rem] h-[1.3rem] text-red-700 cursor-pointer" />
        </button>
      </div>
      <div className="space-y-6">
        <div>Record the refund amount and cancellation reason.</div>
        <form className="flex flex-col gap-6" onSubmit={cancelEvent}>
          <fieldset disabled={loading} className="min-w-0 space-y-4">
            <div>
              Amount received:{" "}
              <strong>
                {Intl.NumberFormat("en-IN", {
                  style: "currency",
                  currency: "INR",
                }).format(paidPaise / 100)}
              </strong>
            </div>
            <div className="space-y-1">
              <label htmlFor="refundAmount">Refund Amount</label>
              <input
                id="refundAmount"
                type="text"
                inputMode="decimal"
                className="modal--input w-full"
                value={refundAmount}
                onChange={(e) => {
                  if (/^\d*(?:\.\d{0,2})?$/.test(e.target.value)) {
                    setRefundAmount(e.target.value);
                    setAmountError("");
                  }
                }}
                placeholder="Enter 0 if no refund"
              />
              {amountError && (
                <p className="text-sm text-red-700" role="alert">
                  {amountError}
                </p>
              )}
            </div>
            <div className="space-y-1">
              <label htmlFor="reasonNote">Cancellation Reason (Optional)</label>
              <textarea
                id="reasonNote"
                rows={4}
                maxLength={2000}
                className="modal--input w-full"
                value={reasonNote}
                onChange={(e) => setReasonNote(e.target.value)}
              />
            </div>
          </fieldset>
          <div className="flex items-start gap-3 border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
            <Warning size={20} className="shrink-0" aria-hidden="true" />
            <div>
              <div className="font-semibold">This action cannot be undone.</div>
              <p>
                This booking will be cancelled and its reserved time released.
                Verify the refund amount before proceeding. To change the event
                date, use Reschedule instead.
              </p>
            </div>
          </div>
          <div className="flex gap-3 mt-2">
            <button
              type="button"
              disabled={loading}
              onClick={close}
              className="border border-neutral-400 px-4 py-2 cursor-pointer disabled:opacity-80"
            >
              Go Back
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-red-900 text-white font-semibold py-2 hover:bg-red-800 transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-80"
            >
              {loading ? (
                <span className="flex justify-center items-center gap-2">
                  Cancelling Event{" "}
                  <Spinner className="animate-spin w-[1.5rem] h-[1.5rem]" />
                </span>
              ) : (
                "Cancel This Event"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
export default CancellationModal;
