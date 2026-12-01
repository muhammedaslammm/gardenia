import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Spinner, Warning, X } from "phosphor-react";

const time = (value) =>
  value && Number.isFinite(new Date(value).getTime())
    ? new Intl.DateTimeFormat("en-IN", {
        timeZone: "Asia/Kolkata",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      })
        .format(new Date(value))
        .toUpperCase()
    : "—";

export default function BlockRemovalModal({
  blocks,
  error,
  loading,
  onCancel,
  onConfirm,
}) {
  const dialog = useRef(null);
  useEffect(() => {
    const previous = document.activeElement;
    dialog.current?.focus();
    return () => previous?.focus();
  }, []);

  const handleKey = (event) => {
    if (event.key === "Escape" && !loading) {
      event.preventDefault();
      onCancel();
    }
    if (event.key === "Tab") {
      const buttons = [
        ...dialog.current.querySelectorAll("button:not(:disabled)"),
      ];
      if (!buttons.length) {
        event.preventDefault();
        return;
      }
      const index = buttons.indexOf(document.activeElement);
      if (
        index === -1 ||
        (event.shiftKey && index === 0) ||
        (!event.shiftKey && index === buttons.length - 1)
      ) {
        event.preventDefault();
        buttons[event.shiftKey ? buttons.length - 1 : 0].focus();
      }
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[200] bg-black/30 flex items-center justify-center p-4">
      <div
        ref={dialog}
        tabIndex={-1}
        onKeyDown={handleKey}
        role="dialog"
        aria-modal="true"
        aria-labelledby="block-removal-title"
        className="w-[40rem] max-w-[95vw] max-h-[90vh] overflow-y-auto bg-white py-4 px-6 mb-[2rem] font--inter-tight outline-none"
      >
        <header>
          <div className="flex justify-between items-center gap-3">
            <h2
              id="block-removal-title"
              className="text-[1.6rem] font-medium font--dm-serif-display"
            >
              Remove Time Blocks?
            </h2>
            <button
              type="button"
              aria-label="Close"
              disabled={loading}
              onClick={onCancel}
              className="text-red-700 cursor-pointer disabled:opacity-80"
            >
              <X className="w-[1.3rem] h-[1.3rem]" />
            </button>
          </div>
        </header>
        <div className="space-y-6">
          <p className="text-red-800 bg-red-50 border border-red-100 p-2">
            The selected event conflicts with the following existing time
            blocks.
          </p>
          {blocks.map((block, index) => (
            <div key={block._id || index} className="border border-neutral-300">
              <div className="bg-neutral-100 px-3 py-2 flex justify-between gap-2 items-center">
                <span className="font-medium capitalize">
                  {(block.stage || "Venue").replaceAll("_", " ")}
                </span>
                <span className="text-xs font-medium text-red-700 bg-red-50 p-1">
                  To be removed
                </span>
              </div>
              <dl className="p-3 space-y-2">
                {[
                  ["Requester", block.requester_name || "Unnamed requester"],
                  ["Start time", time(block.start_time)],
                  ["End time", time(block.end_time)],
                ].map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-4">
                    <dt className="text-neutral-600">{label}</dt>
                    <dd className="text-right break-words min-w-0">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
          <p className="text-xs text-neutral-600">
            All timings are in Indian Standard Time (IST).
          </p>
          <div className="flex items-start gap-3 border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
            <Warning size={20} className="shrink-0" aria-hidden="true" />
            <div>
              <p className="font-semibold">This action cannot be undone.</p>
              <p>
                The affected time blocks will be permanently deleted when the
                booking is saved.
              </p>
            </div>
          </div>
          {error && (
            <p role="alert" className="text-red-700">
              {error}
            </p>
          )}
          <footer className="flex gap-3 mt-2">
            <button
              type="button"
              disabled={loading}
              onClick={onCancel}
              className="border border-neutral-400 px-4 py-2 cursor-pointer disabled:opacity-80"
            >
              {error ? "Close" : "Cancel"}
            </button>
            <button
              type="button"
              disabled={loading || !!error || !blocks.length}
              onClick={onConfirm}
              className="flex-1 bg-green-900 text-white font-semibold py-2 hover:bg-green-800 transition-colors cursor-pointer disabled:opacity-80 disabled:cursor-not-allowed"
            >
              {loading ? (
                <span className="flex justify-center items-center gap-2">
                  Saving...{" "}
                  <Spinner className="animate-spin w-[1.5rem] h-[1.5rem]" />
                </span>
              ) : (
                "Confirm & Continue"
              )}
            </button>
          </footer>
        </div>
      </div>
    </div>,
    document.body,
  );
}
