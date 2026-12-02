import { pastDateMessage } from "../utils/pastDatePolicy";
import dayjs from "dayjs";
import advancedFormat from "dayjs/plugin/advancedFormat";
import { Link } from "react-router-dom";
import getEventMessage from "../utils/getEventMessage";
import getBlockMessage from "../utils/getBlockMessage";
import { useEffect, useRef, useState } from "react";
import { Handshake } from "phosphor-react";
import Block from "./Block";

dayjs.extend(advancedFormat);

const EventDetails = ({
  dateDetails,
  refetchData,
  fetchEvents,
  loading,
  canBook,
  canBlock,
  onBlock,
  pastRestricted,
}) => {
  let {
    events = [],
    blocks = [],
    date = null,
    mainhall_stat = 1,
    minihall_stat = 1,
    mainhall_block_stat = 1,
    minihall_block_stat = 1,
  } = dateDetails;

  blocks = blocks.filter((b) => b.status !== "freeze");

  let message = getEventMessage(mainhall_stat, minihall_stat, events, date);
  let block_message = getBlockMessage(
    events,
    blocks,
    mainhall_block_stat,
    minihall_block_stat,
    date,
    true,
  );

  if (pastRestricted) {
    const restrictedColors = { color: "#9f0712", bg: "#ffe2e2" };
    block_message = {
      ...block_message,
      ...restrictedColors,
      text: "Holding stage for events not available for any halls on this date. Only authorized users can make changes.",
    };
    const availability = message.text
      .replace(/^Booking Available\s*:\s*/i, "")
      .replace(/\.$/, "");
    message = {
      ...message,
      ...restrictedColors,
      text: `${availability || "Booking availability is unavailable"}. Only authorized users can make bookings on past dates.`,
    };
  }

  const formatted_date = date ? date.format("Do MMMM, YYYY - dddd") : "";

  let [showHoldings, setShowHoldings] = useState(false);
  let holdBoxRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (holdBoxRef.current && !holdBoxRef.current.contains(event.target)) {
        setShowHoldings(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  useEffect(() => {
    setShowHoldings(false);
  }, [formatted_date, loading]);

  return (
    <div className="w-full min-w-0 lg:w-4/12 flex flex-col gap-3 relative">
      {/* top block */}

      {/* bottom block */}
      <div className="border bg-white border-neutral-300 h-full flex flex-col gap-3 p-4">
        {loading ? (
          <div className="flex flex-col h-full gap-2 py-1">
            <div className="animation--container w-[10rem] h-[2rem] !rounded-[0rem]">
              <div className="animation--mask animation--loading__effect"></div>
            </div>
            <div className="space-y-4">
              <div className="animation--container w-full h-[9rem] !rounded-[0rem]">
                <div className="animation--mask animation--loading__effect"></div>
              </div>
            </div>
            <div className="animation--container w-full h-[3rem] !rounded-[0rem] mt-auto">
              <div className="animation--mask animation--loading__effect"></div>
            </div>
          </div>
        ) : (
          <>
            <div className="font-medium text-[1rem] sm:text-[1.1rem]">
              {formatted_date}
            </div>
            {!events.length ? (
              <div className=" flex flex-col h-full">
                <div className="text-sm bg-neutral-50 border border-neutral-200 p-4">
                  <div className="text-[1rem] font-medium">
                    No Events added on this date
                  </div>
                  <p className=" text-neutral-800">
                    No bookings are recorded for the selected date.
                  </p>
                </div>
              </div>
            ) : (
              <div className="mb-[2rem]">
                <div className="pb-2 sm:pb-2">
                  <div className="text-[.8rem] sm:text-[.9rem]">{`Total booking: ${events.length}`}</div>
                </div>
                <div className="space-y-2">
                  {events.map((event) => (
                    <Link
                      className={`p-3 flex justify-between gap-3 cursor-pointer border border-neutral-300 hover:bg-green-50 transition-colors ${
                        event.cancelled ? "bg-red-50" : "bg-white"
                      }`}
                      key={event._id}
                      to={`/admin/events/${event._id}`}
                    >
                      {event.cancelled && (
                        <div className="text-xs font-medium text-red-800">
                          This Event is Cancelled
                        </div>
                      )}
                      <div className="flex flex-col gap-3 min-w-0 break-words">
                        <div className="leading-[1.4rem]">
                          <div className="text-[1rem] font-medium">
                            {event.event_name}
                          </div>
                          <div className="text-[.9rem] text-neutral-600">
                            {event.event}
                          </div>
                        </div>
                        <div>
                          <div className="text-[.9rem] capitalize">
                            Stage: {event.stage.split("_").join(" ")}
                          </div>
                          <div className="text-[.9rem]">{`${dayjs(
                            event.start_time,
                          ).format("hh:mm a")} - ${dayjs(event.end_time).format(
                            "hh:mm a",
                          )}`}</div>
                        </div>
                      </div>
                      <div className="flex flex-col justify-between">
                        <div className="text-[1rem] font-medium">
                          # {event.booking_number}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
            <div className="mt-auto flex flex-col gap-2">
              {blocks.length > 0 && (
                <div
                  className="mt-auto flex flex-col relative"
                  ref={holdBoxRef}
                >
                  <button
                    type="button"
                    aria-expanded={showHoldings}
                    className="flex items-center gap-1
            text-blue-900 bg-blue-100 hover:bg-blue-200 transition-colors self-end font-medium cursor-pointer p-2"
                    onClick={() => setShowHoldings(!showHoldings)}
                  >
                    <Handshake className="w-[1.2rem]" />{" "}
                    <div className="">{`Holdings (${blocks.length})`}</div>
                  </button>
                  {showHoldings && (
                    <div className="absolute bottom-full right-0 mb-2 z-30 w-full max-h-[50vh] overflow-y-auto flex flex-col gap-2 bg-white border border-neutral-400 p-3">
                      {blocks.map(
                        ({
                          _id,
                          requester_name,
                          phone_number_1,
                          stage,
                          start_time,
                          end_time,
                        }) => (
                          <Block
                            key={_id}
                            id={_id}
                            name={requester_name}
                            phone={phone_number_1}
                            stage={stage}
                            start={start_time}
                            end={end_time}
                            refetch={refetchData}
                            fetchEvents={fetchEvents}
                            close={() => setShowHoldings(false)}
                          />
                        ),
                      )}
                    </div>
                  )}
                </div>
              )}
              {
                <div
                  className="p-4"
                  style={{
                    color: block_message.color,
                    backgroundColor: block_message.bg,
                  }}
                >
                  {block_message.text}{" "}
                  {canBlock && (
                    <button
                      type="button"
                      className="underline cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                      disabled={pastRestricted}
                      title={pastRestricted ? pastDateMessage : undefined}
                      onClick={onBlock}
                    >
                      Block an event
                    </button>
                  )}
                </div>
              }
              <div
                className="p-4"
                style={{ color: message.color, backgroundColor: message.bg }}
              >
                {message.text}{" "}
              </div>
              {canBook &&
                (pastRestricted ? (
                  <button
                    disabled
                    className="w-full py-2.5 bg-green-900 text-white opacity-50 cursor-not-allowed"
                  >
                    Add Event
                  </button>
                ) : (
                  <Link
                    to={`/admin/events/event-management?date=${date.format("YYYY-MM-DD")}`}
                    className="w-full py-2.5 px-3 bg-green-900 text-white text-[.9rem] font-medium text-center hover:bg-green-800 transition-colors cursor-pointer"
                  >
                    Add Event
                  </Link>
                ))}
            </div>{" "}
          </>
        )}
      </div>
    </div>
  );
};

export default EventDetails;
