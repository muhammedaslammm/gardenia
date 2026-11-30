import { staffPastDate, pastDateMessage } from "../utils/pastDatePolicy";
import RescheduleModal from "./modals/RescheduleModal";
import {
  ArrowSquareOut,
  CaretRight,
  MinusCircle,
  Spinner,
} from "phosphor-react";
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
  let { data = {}, cancelData, dataLoading, getEventData } = useEventData(id);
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
  const settled = data?.payment?.payment_settled || data?.payment?.remaining_amount === 0;

  let getCurrency = (amount) => {
    if (amount == null) return "Not finalized";
    return `${Intl.NumberFormat("en-IN").format(amount)} `;
  };
  let [mode, setMode] = useState(null);

  const handleMode = (type) => {
    setMode(type);
  };

  return (
    <main>
      <div className="text-[.9rem]">
        <Link to="/admin/events">Events</Link>
        <CaretRight className="inline-block w-4 h-4 mb-1 mx-1" />
        <span>Event Details</span>
      </div>
      <div className="mt-4 flex flex-col gap-2">
        {dataLoading ? (
          <>
            <div className="animation--container w-full h-[8rem]">
              <div className="animation--mask animation--loading__effect"></div>
            </div>
            <div className="animation--container w-full h-[10rem]">
              <div className="animation--mask animation--loading__effect"></div>
            </div>
            <div className="animation--container w-full h-[15rem]">
              <div className="animation--mask animation--loading__effect"></div>
            </div>
          </>
        ) : (
          // bg-white border border-neutral-400 p-4
          <>
            <div className="space-y-4">
              <div className="flex justify-between">
                <div>
                  <div className="text-[1.3rem] font-medium">
                    {data?.event_name}
                  </div>
                  <div>{`Booking Number : ${data?.booking_number}`}</div>
                </div>
                <div className="text-end">
                  <div className="text-[1.3rem] font-medium">
                    {dayjs(data?.date).format("Do MMMM, YYYY")}
                  </div>
                  <div>{`${dayjs(data?.start_time).format("hh:mm a")} - ${dayjs(
                    data?.end_time,
                  ).format("hh:mm a")}`}</div>
                </div>
              </div>
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2 font-medium">
                  <div
                    className={` capitalize px-2 py-1.5 ${cancelData ? "text-red-800 bg-red-100/80" : "text-green-800 bg-green-100/80"} `}
                  >{`Stage : ${data?.stage.split("_").join(" ")}`}</div>
                  <div
                    className={` capitalize px-2 py-1.5 ${cancelData ? "text-red-800 bg-red-100/80" : "text-green-800 bg-green-100/80"}`}
                  >{`Event : ${data?.event}`}</div>
                  {(data?.reschedule_count ?? 0) > 0 && (
                    <div className=" capitalize inline-block px-2 py-1.5 text-amber-800 bg-amber-100">
                      Rescheduled{" "}
                      {data.reschedule_count === 1
                        ? "once"
                        : `${data.reschedule_count} times`}
                    </div>
                  )}
                  {cancelData && (
                    <div className=" capitalize px-2 py-1.5 text-red-800 bg-red-100/80">
                      Event Cancelled
                    </div>
                  )}
                </div>
              </div>
            </div>
            <section className="w-full space-y-2 mt-4 mb-4">
              <div className="font-medium">Contact Information</div>
              <div className="bg-white border border-neutral-400">
                <div className="grid grid-cols-4 text-center border-b border-neutral-400">
                  {Object.keys(data?.contact_details || {}).map((item, i) => (
                    <div key={i} className="capitalize py-3">
                      {item.split("_").join(" ")}
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-4 text-center">
                  {Object.values(data?.contact_details || {}).map((item, i) => (
                    <div key={i} className="py-3">
                      {item ?? "-"}
                    </div>
                  ))}
                </div>
              </div>
            </section>
            <section className="w-full space-y-4">
              <section className="flex flex-col gap-2">
                <div className="flex justify-between items-end">
                  <div className="font-medium">Payment Information</div>
                  {!dataLoading && (
                    <div className="flex items-center gap-2">
                      {!finalized && !data?.cancelled && (
                        <button
                          className="border border-red-800 text-red-800 bg-white hover:text-red-700 hover:border-red-700 transition-colors font-medium  px-2 py-1 cursor-pointer"
                          onClick={() => handleMode("finalize")}
                        >
                          Finalize amount
                        </button>
                      )}
                      {finalized &&
                        !data?.cancelled && (
                          <button disabled={settled} title={settled ? "Booking amount settled" : undefined}
                            className="disabled:opacity-50 disabled:cursor-not-allowed border border-black text-black bg-white hover:bg-neutral-100 transition-colors font-medium  px-2 py-1 cursor-pointer "
                            onClick={() => handleMode("discount")}
                          >
                            Add discount
                          </button>
                        )}
                      {finalized &&
                        !data?.cancelled && (
                          <button
                            className="border border-red-800 text-red-800 bg-white disabled:opacity-50 disabled:cursor-not-allowed hover:bg-red-50/50 transition-colors font-medium  px-2 py-1 cursor-pointer "
                            disabled={settled} title={settled ? "Booking amount settled" : undefined} onClick={() => handleMode("new")}
                          >
                            Add new payment
                          </button>
                        )}
                    </div>
                  )}
                </div>

                <div className="p-4 bg-white border border-neutral-400">
                  <div className="flex justify-between items-end py-2 border-b border-neutral-400 font-medium">
                    <div>Total Amount</div>
                    <div>{getCurrency(data?.payment.total_amount)}</div>
                  </div>
                  {data?.payment.payment_timeline.map((tl) => (
                    <div
                      className="flex justify-between items-start py-2 border-b border-neutral-400"
                      key={tl._id}
                    >
                      <div className="">
                        <div className="capitalize">
                          {`${tl.payment_type} Amount ${tl.payment_mode ? `(${tl.payment_mode})` : ""}`}
                        </div>
                        <div>
                          {(tl.recorded_by
                            ? [tl.recorded_by]
                            : (tl.timeline ?? [])
                          ).map((tl2, index) => (
                            <div
                              key={index}
                              className="text-[.9rem] flex justify-between items-center gap-2 italic text-neutral-700"
                            >
                              <div>
                                {tl2.note
                                  ? tl2.note
                                  : `Recorded by ${tl2.username}`}
                              </div>
                              <div>{`${dayjs(tl2.date).format(
                                "DD-MM-YYYY",
                              )}, ${dayjs(tl2.date).format("hh:mm a")}`}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div>{getCurrency(tl.paid_amount)}</div>
                    </div>
                  ))}
                  <div className="flex justify-between items-end font-medium py-2">
                    {data?.payment.payment_settled ? (
                      <>
                        <div className="text-green-800">Amount Settled</div>
                        <div className="text-green-800">
                          {getCurrency(data?.payment.total_amount)}
                        </div>
                      </>
                    ) : (
                      <>
                        <div>Remaining Amount</div>
                        <div>{getCurrency(data?.payment.remaining_amount)}</div>
                      </>
                    )}
                  </div>
                  {cancelData && (
                    <div className="flex items-center justify-between text-red-800 font-medium border-t border-neutral-400 pt-2">
                      <div>Refund Amount</div>
                      <div>{getCurrency(cancelData?.refundAmount)}</div>
                    </div>
                  )}
                </div>
              </section>
              <section className="p-4 border border-neutral-400 bg-white space-y-6">
                <div className="flex justify-between items-end ">
                  <div className="">Add-ons / Supplemental Charges</div>
                  {!data?.cancelled && (
                    <button
                      className="border border-black text-black bg-white  transition-colors font-medium  px-2 py-1 cursor-pointer"
                      onClick={() => handleMode("expence")}
                    >
                      Add charges
                    </button>
                  )}
                </div>

                {data?.addon_charges?.total_amount ? (
                  <div>
                    <div className="flex justify-between pb-1 border-b border-neutral-300 font-medium">
                      <div>Charges</div>
                      <div>Amount</div>
                    </div>
                    <div>
                      {data.addon_charges.items.map((item, i) => (
                        <div className="flex justify-between py-1 border-b border-neutral-300">
                          <div>{item.charge_name}</div>
                          <div>{item.amount}</div>
                        </div>
                      ))}
                      <div className="flex justify-between font-medium py-1">
                        <div>Total Amount</div>
                        <div>{data.addon_charges.total_amount}</div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="border border-neutral-400 bg-white p-4">
                    <div className="font-medium">
                      No Add-ons / Supplemental Charges for this event
                    </div>
                    <div>
                      This event haven't cost any add-ons or supplemental
                      charges.
                    </div>
                  </div>
                )}
              </section>
            </section>
            <div className="self-end flex items-center gap-2 mt-8">
              {!data?.cancelled && (
                <button
                  className="text-red-800 border border-red-800 bg-white hover:text-red-700 hover:border-text-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium  px-2 py-1 cursor-pointer "
                  disabled={pastRestricted} title={pastRestricted ? pastDateMessage : undefined} onClick={() => handleMode("cancellation")}
                >
                  Cancel this event
                </button>
              )}
              {canReschedule && (
                <button
                  className="disabled:opacity-50 disabled:cursor-not-allowed bg-white text-black border border-black font-medium px-2 py-1 cursor-pointer "
                  disabled={pastRestricted} title={pastRestricted ? pastDateMessage : undefined} onClick={() => handleMode("reschedule")}
                >
                  Reschedule event
                </button>
              )}
              {["owner", "supervisor", "staff"].includes(user?.role) &&
                !data?.cancelled && (pastRestricted ? <button disabled title={pastDateMessage} className="bg-black text-white px-2 py-1 opacity-50 cursor-not-allowed">Update this event</button> :
                  <div className="border border-black bg-black text-white  transition-colors font-medium  px-2 py-1 cursor-pointer ">
                    <Link
                      to={`/admin/events/event-management?date=${data?.date}&event=${id}`}
                    >
                      Update this event
                    </Link>
                  </div>
                )}
            </div>
          </>
        )}
      </div>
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
