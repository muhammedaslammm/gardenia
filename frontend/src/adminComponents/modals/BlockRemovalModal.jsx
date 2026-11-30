import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Spinner, Warning, X } from "phosphor-react";

const time = value => value && Number.isFinite(new Date(value).getTime())
  ? new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: true }).format(new Date(value)).toUpperCase()
  : "—";

export default function BlockRemovalModal({ blocks, error, loading, onCancel, onConfirm }) {
  const dialog = useRef(null);
  useEffect(() => {
    const previous = document.activeElement;
    dialog.current?.focus();
    return () => previous?.focus();
  }, []);

  const handleKey = event => {
    if (event.key === "Escape" && !loading) { event.preventDefault(); onCancel(); }
    if (event.key === "Tab") {
      const buttons = [...dialog.current.querySelectorAll("button:not(:disabled)")];
      if (!buttons.length) { event.preventDefault(); return; }
      const index = buttons.indexOf(document.activeElement);
      if (index === -1 || (event.shiftKey && index === 0) || (!event.shiftKey && index === buttons.length - 1)) {
        event.preventDefault();
        buttons[event.shiftKey ? buttons.length - 1 : 0].focus();
      }
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[200] bg-black/30 flex items-center justify-center p-4">
      <div ref={dialog} tabIndex={-1} onKeyDown={handleKey} role="dialog" aria-modal="true" aria-labelledby="block-removal-title" className="w-[36rem] max-w-full max-h-[90vh] flex flex-col bg-white font--inter-tight outline-none">
        <header className="p-5 border-b border-neutral-300">
          <div className="flex justify-between items-center gap-3">
            <h2 id="block-removal-title" className="text-2xl font-medium">Remove Time Blocks?</h2>
            <button type="button" aria-label="Close" disabled={loading} onClick={onCancel} className="text-red-700 cursor-pointer disabled:opacity-50"><X size={22} /></button>
          </div>
          <p className="text-sm text-neutral-600 mt-1">Confirmation required to proceed with the booking.</p>
        </header>
        <div className="p-5 space-y-4 overflow-y-auto min-h-0 text-sm">
          <p>The selected event conflicts with the following existing time blocks.</p>
          {blocks.map((block, index) => (
            <div key={block._id || index} className="border border-neutral-300">
              <div className="bg-neutral-100 px-3 py-2 flex justify-between gap-2 items-center">
                <span className="font-medium capitalize">{(block.stage || "Venue").replaceAll("_", " ")}</span>
                <span className="text-xs text-red-700">To be removed</span>
              </div>
              <dl className="p-3 space-y-2">
                {[["Requester", block.requester_name || "Unnamed requester"], ["Start time", time(block.start_time)], ["End time", time(block.end_time)]].map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-4"><dt className="text-neutral-600">{label}</dt><dd className="text-right break-words min-w-0">{value}</dd></div>
                ))}
              </dl>
            </div>
          ))}
          <p className="text-xs text-neutral-600">All timings are in Indian Standard Time (IST).</p>
          <div className="flex items-start gap-2">
            <Warning size={22} className="text-red-700 shrink-0" />
            <div><p className="font-medium text-red-700">This action cannot be undone.</p><p className="text-neutral-600">The affected time blocks will be permanently deleted when the booking is saved.</p></div>
          </div>
          {error && <p role="alert" className="text-red-700">{error}</p>}
        </div>
        <footer className="bg-neutral-100 border-t border-neutral-300 p-4 flex justify-end gap-3 flex-wrap">
          <button type="button" disabled={loading} onClick={onCancel} className="bg-white border border-neutral-300 px-4 py-2 cursor-pointer disabled:opacity-50">{error ? "Close" : "Cancel"}</button>
          <button type="button" disabled={loading || !!error || !blocks.length} onClick={onConfirm} className="bg-green-900 text-white px-4 py-2 font-medium cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2">{loading ? <><Spinner className="animate-spin" size={20} /> Saving...</> : "Confirm & Continue"}</button>
        </footer>
      </div>
    </div>, document.body
  );
}
