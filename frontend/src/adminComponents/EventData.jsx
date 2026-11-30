import { staffPastDate, pastDateMessage } from "../utils/pastDatePolicy";
import RescheduleModal from "./modals/RescheduleModal";
import { CaretRight } from "phosphor-react";
import { Link, useParams } from "react-router-dom";
import useEventData from "../hooks/useEventData";
import dayjs from "dayjs";
import { useContext, useState } from "react";
import { AuthContext } from "../contexts/AuthContext";
import { createPortal } from "react-dom";
import FinalizeAmountModal from "./modals/FinalizeAmountModal";
import NewPaymentModal from "./modals/NewPaymentModal";
import AddonModal from "./modals/AddonModal";
import DiscountModal from "./modals/DiscountModal";
import CancellationModal from "./modals/CancellationModal";

const EventData = () => {
  let { id } = useParams();
  let {
    data = {},
    cancelData,
    cancelDataLoading,
    dataLoading,
    getEventData,
  } = useEventData(id);
  let { user } = useContext(AuthContext);

  const indiaDay = (value) =>
    new Date(+new Date(value) + 330 * 60000).toISOString().slice(0, 10);
  const canReschedule =
    data &&
    !data.cancelled &&
    (["owner", "supervisor"].includes(user?.role) ||
      (user?.role === "staff" &&
        data.timeline?.[0]?.username === user.username &&
        data.createdAt &&
        indiaDay(data.createdAt) === indiaDay(Date.now())));
  const finalized = data?.payment?.total_amount != null;
  const pastRestricted = staffPastDate(user?.role, data?.date);
  const settled =
    data?.payment?.payment_settled || data?.payment?.remaining_amount === 0;

  const [mode, setMode] = useState(null);
  const handleMode = setMode;
  const payment = data?.payment ?? {};
  const entries = payment.payment_timeline ?? [];
  const received = entries.reduce(
    (sum, entry) =>
      sum +
      (entry.payment_type !== "discount" ? Number(entry.paid_amount ?? 0) : 0),
    0,
  );
  const discount = entries.reduce(
    (sum, entry) =>
      sum +
      (entry.payment_type === "discount" ? Number(entry.paid_amount ?? 0) : 0),
    0,
  );
  const currency = (amount) =>
    amount == null
      ? "Not finalized"
      : new Intl.NumberFormat("en-IN", {
          style: "currency",
          currency: "INR",
          maximumFractionDigits: 2,
          minimumFractionDigits: 0,
        }).format(amount);
  const readable = (value) =>
    value
      ? String(value)
          .replaceAll("_", " ")
          .replace(/\b\w/g, (c) => c.toUpperCase())
      : "—";
  const dateText = (value, format) =>
    value && dayjs(value).isValid() ? dayjs(value).format(format) : "—";
  const phone = (value) =>
    value ? (
      <a className="text-green-900 hover:underline" href={`tel:${value}`}>
        {value}
      </a>
    ) : (
      "—"
    );
  const contact = data?.contact_details ?? {};
  const cancelled = Boolean(data?.cancelled);
  const total = payment.total_amount;
  const progress =
    finalized &&
    total > 0 &&
    received >= 0 &&
    discount >= 0 &&
    received + discount <= total;
  const button =
    "border px-4 py-2.5 text-sm font-medium cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors";
  const primary = `${button} bg-green-900 border-green-900 text-white enabled:hover:bg-green-800`;
  const outline = `${button} bg-white border-neutral-400 text-neutral-900 enabled:hover:bg-neutral-100`;
  const danger = `${button} bg-white border-red-800 text-red-800 enabled:hover:bg-red-50`;
  const th = "px-4 py-3 text-left font-medium text-neutral-700";
  const td = "px-4 py-3 align-top";

  return (
    <main className="font--inter-tight min-w-0 space-y-5">
      <div className="text-sm text-neutral-600">
        <Link className="hover:underline" to="/admin/events">
          Events
        </Link>
        <CaretRight className="inline-block w-4 h-4 mx-1" />
        <span>Event Details</span>
      </div>
      {dataLoading ? (
        <div className="space-y-4" aria-busy="true">
          {[128, 240, 240].map((height, index) => (
            <div
              key={index}
              className="animation--container w-full"
              style={{ height }}
            >
              <div className="animation--mask animation--loading__effect" />
            </div>
          ))}
        </div>
      ) : (
        data && (
          <div className="space-y-7">
            <header className="space-y-3 border-b border-neutral-300 pb-5">
              <div className="flex flex-wrap justify-between items-start gap-3">
                <div>
                  <p className="text-sm text-neutral-600">
                    Booking Number : {data.booking_number}
                  </p>
                  <h1 className="text-2xl font-medium">{data.event_name}</h1>
                </div>
                <div className="text-sm sm:text-right">
                  <p className="font-medium text-lg">
                    {dateText(data.date, "Do MMMM, YYYY")}
                  </p>
                  <p>
                    {dateText(data.start_time, "hh:mm a")} –{" "}
                    {dateText(data.end_time, "hh:mm a")}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 text-sm font-medium">
                {[readable(data.stage), readable(data.event)].map(
                  (label, i) => (
                    <span
                      key={i}
                      className={`px-3 py-1.5 ${cancelled ? "bg-red-100 text-red-800" : "bg-green-100 text-green-800"}`}
                    >
                      {label}
                    </span>
                  ),
                )}
              </div>
              <div className="flex flex-wrap justify-between gap-2 bg-neutral-100 px-3 py-2 text-sm">
                <span className={cancelled ? "text-red-800" : "text-green-900"}>
                  {cancelled
                    ? "Event Cancelled"
                    : new Date(data.end_time) < new Date()
                      ? "Completed"
                      : "Booking confirmed"}
                </span>
                {(data.reschedule_count ?? 0) > 0 && (
                  <span className="text-amber-800">
                    Rescheduled{" "}
                    {data.reschedule_count === 1
                      ? "once"
                      : `${data.reschedule_count} times`}
                  </span>
                )}
              </div>
            </header>
            <section className="border border-neutral-300 bg-white">
              <h2 className="bg-neutral-100 px-4 py-3 text-lg font-medium border-b border-neutral-300">
                Booking &amp; Customer Information
              </h2>
              <dl className="grid grid-cols-1 sm:grid-cols-2 text-sm">
                {[
                  ["Booking number", data.booking_number],
                  ["Customer name", contact.booker_name],
                  ["Event name", data.event_name],
                  ["Primary phone", phone(contact.phone_number_1)],
                  ["Event type", readable(data.event)],
                  ["Secondary phone", phone(contact.phone_number_2)],
                  ["Venue", readable(data.stage)],
                  ["Address", contact.address || "—"],
                  ["Event date", dateText(data.date, "DD MMM YYYY")],
                  [
                    "Start & end time",
                    `${dateText(data.start_time, "hh:mm a")} – ${dateText(data.end_time, "hh:mm a")}`,
                  ],
                ].map(([label, value], i) => (
                  <div
                    key={label}
                    className={`min-w-0 px-4 py-3 border-neutral-200 ${i < 9 ? "border-b" : ""} ${i === 8 ? "sm:border-b-0" : ""} ${i % 2 === 0 ? "sm:border-r" : ""}`}
                  >
                    <dt className="text-neutral-600">{label}</dt>
                    <dd className="mt-1 font-medium break-words">
                      {value ?? "—"}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
            <section className="space-y-3">
              <div>
                <h2 className="text-lg font-medium">Payment Information</h2>
                <p className="text-sm text-neutral-600">
                  Agreed booking amount, received payments and outstanding
                  balance.
                </p>
              </div>
              <div className="border border-neutral-300 bg-white">
                <div className="grid grid-cols-2 xl:grid-cols-4 divide-neutral-200">
                  {[
                    ["Agreed amount", total],
                    ["Amount received", received],
                    ["Total discount", discount],
                    ["Remaining amount", payment.remaining_amount],
                  ].map(([label, amount], i) => (
                    <div
                      key={label}
                      className={`p-4 min-w-0 ${i % 2 === 0 ? "border-r" : ""} ${i < 2 ? "border-b xl:border-b-0" : ""} ${i === 1 ? "xl:border-r" : ""} border-neutral-200`}
                    >
                      <p className="text-sm text-neutral-600">{label}</p>
                      <p
                        className={`mt-1 text-xl font-medium tabular-nums break-words ${i === 1 ? "text-green-800" : i === 3 && finalized ? (settled ? "text-green-800" : "text-amber-800") : ""}`}
                      >
                        {currency(i === 3 && !finalized ? null : amount)}
                      </p>
                      {i === 3 && finalized && settled && (
                        <p className="text-sm text-green-800">Amount settled</p>
                      )}
                    </div>
                  ))}
                </div>
                {progress && !cancelled && (
                  <div className="border-t border-neutral-200 p-4 space-y-2">
                    <div className="flex justify-between text-sm text-neutral-600">
                      <span>Booking amount settlement</span>
                      <span>
                        {Math.round(((received + discount) / total) * 100)}%
                      </span>
                    </div>
                    <div
                      className="flex h-2 bg-neutral-200 overflow-hidden"
                      role="img"
                      aria-label={`${Math.round(((received + discount) / total) * 100)}% settled`}
                    >
                      <div
                        className="bg-green-800"
                        style={{ width: `${(received / total) * 100}%` }}
                      />
                      <div
                        className="bg-neutral-500"
                        style={{ width: `${(discount / total) * 100}%` }}
                      />
                    </div>
                    <div className="flex gap-4 text-xs text-neutral-600">
                      <span>
                        <span className="text-green-800">●</span> Received
                      </span>
                      <span>
                        <span className="text-neutral-500">●</span> Discount
                      </span>
                    </div>
                  </div>
                )}
                {cancelled && (
                  <div className="border-t border-neutral-200 p-4 flex justify-between text-red-800 font-medium">
                    <span>Refund amount</span>
                    <span>
                      {cancelDataLoading
                        ? "Loading…"
                        : cancelData
                          ? currency(cancelData.refundAmount)
                          : "Unavailable"}
                    </span>
                  </div>
                )}
              </div>
            </section>
            <section className="space-y-3">
              <div className="flex items-end justify-between gap-2">
                <div>
                  <h2 className="text-lg font-medium">Payment History</h2>
                  <p className="text-sm text-neutral-600">
                    View all payments and discounts recorded against this
                    booking
                  </p>
                </div>
                {!cancelled && (
                  <div className="flex flex-wrap justify-end gap-2">
                    {!finalized ? (
                      <button
                        className={primary}
                        onClick={() => handleMode("finalize")}
                      >
                        Finalize Amount
                      </button>
                    ) : (
                      <>
                        <button
                          className={outline}
                          disabled={settled}
                          title={settled ? "Booking amount settled" : undefined}
                          onClick={() => handleMode("discount")}
                        >
                          Add Discount
                        </button>
                        <button
                          className={primary}
                          disabled={settled}
                          title={settled ? "Booking amount settled" : undefined}
                          onClick={() => handleMode("new")}
                        >
                          Add Payment
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
              {entries.length ? (
                <div className="overflow-x-auto border border-neutral-300 bg-white">
                  <table className="w-full min-w-[520px] text-sm">
                    <thead className="bg-neutral-100 border-b border-neutral-300">
                      <tr>
                        {[
                          "Date & Time",
                          "Description",
                          "Recorded by",
                          "Amount",
                        ].map((label, i) => (
                          <th
                            key={label}
                            className={`${th} ${i === 3 ? "text-right" : ""}`}
                          >
                            {label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200">
                      {entries.map((entry, i) => {
                        const records = entry.recorded_by
                          ? [entry.recorded_by]
                          : (entry.timeline ?? []);
                        return (
                          <tr key={entry._id ?? i}>
                            <td className={td}>
                              {records.length
                                ? records.map((record, j) => (
                                    <div key={j} className="mb-1">
                                      <div>
                                        {dateText(record.date, "DD MMM YYYY")}
                                      </div>
                                      <div className="text-neutral-600">
                                        {dateText(record.date, "hh:mm a")}
                                      </div>
                                    </div>
                                  ))
                                : "—"}
                            </td>
                            <td
                              className={`${td} ${entry.payment_type === "discount" ? "text-amber-800" : ""}`}
                            >
                              {readable(entry.payment_type)}
                              <div className="text-xs text-neutral-600">
                                {entry.payment_type === "discount"
                                  ? "—"
                                  : entry.payment_mode === "upi"
                                    ? "UPI"
                                    : readable(entry.payment_mode)}
                              </div>
                            </td>
                            <td className={td}>
                              {records.length
                                ? records.map((record, j) => (
                                    <div key={j} className="mb-1">
                                      {record.username || "—"}
                                      {record.note && (
                                        <div className="text-xs text-neutral-600">
                                          {record.note}
                                        </div>
                                      )}
                                    </div>
                                  ))
                                : "—"}
                            </td>
                            <td
                              className={`${td} text-right font-medium tabular-nums whitespace-nowrap`}
                            >
                              {currency(entry.paid_amount)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="border border-neutral-300 bg-white p-4 text-sm text-neutral-600">
                  No payment entries recorded.
                </div>
              )}
            </section>
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-medium">
                    Add-ons / Supplemental Charges
                  </h2>
                  <p className="text-sm text-neutral-600">
                    Additional charges independent of the agreed booking amount.
                  </p>
                </div>
                {!cancelled && (
                  <button
                    className={outline}
                    onClick={() => handleMode("expence")}
                  >
                    Add Charges
                  </button>
                )}
              </div>
              {data.addon_charges?.items?.length ? (
                <div className="border border-neutral-300 bg-white">
                  <table className="w-full text-sm">
                    <thead className="bg-neutral-100 border-b border-neutral-300">
                      <tr>
                        <th className={th}>Description</th>
                        <th className={`${th} text-right`}>Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200">
                      {data.addon_charges.items.map((item, i) => (
                        <tr key={i}>
                          <td className={td}>{item.charge_name}</td>
                          <td className={`${td} text-right tabular-nums`}>
                            {currency(item.amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="border-t border-neutral-300 font-medium">
                      <tr>
                        <td className={td}>Total charges</td>
                        <td className={`${td} text-right`}>
                          {currency(data.addon_charges.total_amount)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              ) : (
                <div className="border border-neutral-300 bg-white p-4 text-sm text-neutral-600">
                  No add-ons or supplemental charges recorded.
                </div>
              )}
            </section>
            {!cancelled && (
              <div className="border-t border-neutral-300 pt-4 space-y-2">
                <div className="flex flex-wrap justify-end gap-2">
                  <button
                    className={danger}
                    disabled={pastRestricted}
                    title={pastRestricted ? pastDateMessage : undefined}
                    onClick={() => handleMode("cancellation")}
                  >
                    Cancel Event
                  </button>
                  {canReschedule && (
                    <button
                      className={outline}
                      disabled={pastRestricted}
                      title={pastRestricted ? pastDateMessage : undefined}
                      onClick={() => handleMode("reschedule")}
                    >
                      Reschedule Event
                    </button>
                  )}
                  {["owner", "supervisor", "staff"].includes(user?.role) &&
                    (pastRestricted ? (
                      <button
                        className={`${button} bg-black text-white`}
                        disabled
                        title={pastDateMessage}
                      >
                        Update Event
                      </button>
                    ) : (
                      <Link
                        className={`${button} bg-black text-white`}
                        to={`/admin/events/event-management?date=${data.date}&event=${id}`}
                      >
                        Update Event
                      </Link>
                    ))}
                </div>
                {pastRestricted && (
                  <p className="text-right text-sm text-red-800">
                    {pastDateMessage}
                  </p>
                )}
              </div>
            )}
          </div>
        )
      )}
      {mode &&
        createPortal(
          <div className="fixed inset-0 bg-black/30 flex justify-center items-center z-200">
            {mode === "reschedule" && (
              <RescheduleModal
                event={data}
                handleMode={handleMode}
                refetch={getEventData}
              />
            )}
            {mode === "finalize" && (
              <FinalizeAmountModal
                eventId={id}
                handleMode={handleMode}
                refetch={getEventData}
              />
            )}
            {mode === "new" && (
              <NewPaymentModal
                handleMode={handleMode}
                remainingAmount={data?.payment.remaining_amount}
                eventId={data?._id}
                refetch={getEventData}
              />
            )}
            {mode === "expence" && (
              <AddonModal
                handleMode={handleMode}
                eventId={data._id}
                refetch={getEventData}
              />
            )}
            {mode === "discount" && (
              <DiscountModal
                eventId={data._id}
                handleMode={handleMode}
                remainingAmount={data?.payment.remaining_amount}
                refetch={getEventData}
              />
            )}
            {mode === "cancellation" && (
              <CancellationModal
                eventId={data._id}
                handleMode={handleMode}
                payment_timeline={data?.payment?.payment_timeline}
                refetch={getEventData}
              />
            )}
          </div>,
          document.getElementById("modal--event"),
        )}
    </main>
  );
};

export default EventData;
