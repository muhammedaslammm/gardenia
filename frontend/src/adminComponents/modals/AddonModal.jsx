import { useRef, useState, useEffect } from "react";
import { Spinner, Trash, Warning, X } from "phosphor-react";
import { toast } from "sonner";
import { apiRequest } from "../../utils/api";
export default function AddonModal({ handleMode, eventId, refetch }) {
  const [existing, setExisting] = useState([]),
    [items, setItems] = useState([]),
    [name, setName] = useState(""),
    [amount, setAmount] = useState(""),
    [loading, setLoading] = useState(false),
    [ready, setReady] = useState(false);
  const busy = useRef(false);
  useEffect(() => {
    apiRequest(`/api/events/${eventId}/add-ons`)
      .then((r) => {
        setExisting(r.charges?.addon_charges?.items || []);
        setReady(true);
      })
      .catch((e) => toast.error(e.message));
  }, [eventId]);
  const add = (e) => {
    e.preventDefault();
    if (busy.current) return;
    if (
      !name.trim() ||
      !/^\d+(?:\.\d{1,2})?$/.test(amount) ||
      Number(amount) <= 0
    ) {
      toast.error("Enter a charge name and positive amount");
      return;
    }
    setItems((old) => [...old, { charge_name: name.trim(), amount }]);
    setName("");
    setAmount("");
  };
  const submit = async () => {
    if (busy.current || !ready || !items.length) return;
    busy.current = true;
    setLoading(true);
    try {
      await apiRequest(`/api/events/${eventId}/add-ons`, {
        method: "POST",
        body: { items },
      });
      toast.success("Charges recorded");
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
        <div className="text-[1.6rem] font-medium font--dm-serif-display">
          Add-ons / Supplemental Charges
        </div>
        <button
          type="button"
          aria-label="Close"
          disabled={loading}
          onClick={() => {
            if (!busy.current) handleMode(null);
          }}
        >
          <X className="w-[1.3rem] h-[1.3rem] text-red-700 cursor-pointer" />
        </button>
      </div>
      <div className="space-y-6">
        <div>Record additional charges already paid for this event.</div>
        <section className="space-y-2">
          <h3 className="font-medium">Previously recorded (read-only)</h3>
          {existing.map((item, i) => (
            <div
              key={i}
              className="flex justify-between gap-2 border-b border-neutral-200 py-2"
            >
              <span>{item.charge_name}</span>
              <span>₹{item.amount}</span>
            </div>
          ))}
          {ready && !existing.length && (
            <p className="text-sm text-neutral-500">No charges recorded.</p>
          )}
        </section>
        <form
          onSubmit={add}
          className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2 items-end"
        >
          <label className="flex flex-col gap-1 min-w-0">
            Charge Name
            <input
              className="modal--input w-full"
              placeholder="Charge name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={loading}
            />
          </label>
          <label className="flex flex-col gap-1 min-w-0">
            Amount
            <input
              className="modal--input w-full"
              placeholder="Amount"
              type="text"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              disabled={loading}
            />
          </label>
          <button
            type="submit"
            className="border border-green-900 text-green-900 px-4 py-2 cursor-pointer disabled:opacity-80"
            disabled={loading}
          >
            Add
          </button>
        </form>
        <section className="space-y-2">
          <h3 className="font-medium">New charges</h3>
          {items.map((item, i) => (
            <div
              key={i}
              className="flex justify-between gap-2 border-b border-neutral-200 py-2"
            >
              <span>
                {item.charge_name} — ₹{item.amount}
              </span>
              <button
                type="button"
                className="text-red-800 cursor-pointer"
                disabled={loading}
                onClick={() => setItems((old) => old.filter((_, j) => j !== i))}
              >
                <Trash className="w-[1.4rem] h-[1.4rem]" />
              </button>
            </div>
          ))}
          {!items.length && (
            <p className="text-sm text-neutral-500">No new charges added.</p>
          )}
        </section>
        <div className="flex items-start gap-3 border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          <Warning size={20} className="shrink-0" aria-hidden="true" />
          <div>
            <div className="font-semibold">This action cannot be undone.</div>
            <p>
              Once recorded, these charges cannot be edited or deleted. Please
              verify all charge details before proceeding.
            </p>
          </div>
        </div>
        <div className="flex gap-3 mt-2">
          <button
            type="button"
            disabled={loading}
            className="border border-neutral-400 px-4 py-2 cursor-pointer disabled:opacity-80"
            onClick={() => {
              if (!busy.current) handleMode(null);
            }}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={!ready || loading || !items.length}
            className="flex-1 bg-green-900 text-white font-semibold py-2 hover:bg-green-800 transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-80"
          >
            {loading ? (
              <span className="flex justify-center items-center gap-2">
                Recording Charges{" "}
                <Spinner className="animate-spin w-[1.5rem] h-[1.5rem]" />
              </span>
            ) : (
              "Record Charges"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
