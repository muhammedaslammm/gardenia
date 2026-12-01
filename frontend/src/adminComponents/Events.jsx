import { staffPastDate, pastDateMessage } from "../utils/pastDatePolicy";
import { useContext } from "react";
import { AuthContext } from "../contexts/AuthContext";
import { useState } from "react";
import { Link } from "react-router-dom";
import { createPortal } from "react-dom";
import BlockModal from "./modals/BlockModal";
import useEvents from "../hooks/useEvents";
import { weekDays } from "../data/days.js";
import { CalendarCheck, CaretRight, CaretLeft, Spinner } from "phosphor-react";
import EventDetails from "./EventDetails.jsx";
import CustomModal from "./CustomModal.jsx";
import dayjs from "dayjs";
import localeData from "dayjs/plugin/localeData";
import Filter from "./eventUtils/Filter.jsx";
import EventSearch from "./eventUtils/EventSearch.jsx";
import ExcelDownload from "./eventUtils/ExcelDownload.jsx";

dayjs.extend(localeData);

const Events = () => {
  const {
    dates,
    datesLoading,
    detailsLoading,
    date,
    selectedDate,
    setselectedDate,
    month,
    handleDate,
    dateDetails,
    eventDelete,
    refetchData,
    fetchEvents,
  } = useEvents();

  const { user } = useContext(AuthContext);
  const pastRestricted = staffPastDate(
    user?.role,
    selectedDate.format("YYYY-MM-DD"),
  );
  const [blockModal, setBlockModal] = useState(false);
  const ready =
    !detailsLoading && dateDetails.date?.isSame(selectedDate, "day");
  const canBook =
    ready &&
    (dateDetails.mainhall_stat !== 0 || dateDetails.minihall_stat !== 0);
  const canBlock =
    ready &&
    (dateDetails.mainhall_block_stat !== 0 ||
      dateDetails.minihall_block_stat !== 0);

  return (
    <section className="flex flex-col gap-4 font--inter-tight">
      <h1>Events</h1>
      <div>
        <h1 className="text-xl font-semibold">Event Management</h1>
        <p className="text-sm text-neutral-600">
          View and manage event bookings and time blocks for each hall.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="w-full lg:w-[calc(66.666%-0.5rem)] flex flex-wrap items-center gap-2">
          <Filter
            selectedDate={selectedDate}
            setselectedDate={setselectedDate}
          />
          <EventSearch />
          <div className="flex gap-1 ml-auto">
            <button
              type="button"
              aria-label="Previous month"
              onClick={month.decrementMonth}
              className="border border-neutral-300 bg-white p-2.5 hover:bg-green-50 cursor-pointer"
            >
              <CaretLeft size={18} />
            </button>
            <button
              type="button"
              aria-label="Next month"
              onClick={month.incrementMonth}
              className="border border-neutral-300 bg-white p-2.5 hover:bg-green-50 cursor-pointer"
            >
              <CaretRight size={18} />
            </button>
          </div>
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <ExcelDownload />
          {canBlock && (
            <button
              type="button"
              className="border border-neutral-300 bg-white px-3 py-2 text-sm text-blue-900 hover:bg-blue-50 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={pastRestricted}
              title={pastRestricted ? pastDateMessage : undefined}
              onClick={() => setBlockModal(true)}
            >
              Block Event
            </button>
          )}
          {canBook &&
            (pastRestricted ? (
              <button
                disabled
                title={pastDateMessage}
                className="bg-green-900 text-white px-3 py-2 text-sm opacity-50 cursor-not-allowed"
              >
                Add Event
              </button>
            ) : (
              <Link
                className="bg-green-900 text-white px-3 py-2 text-sm font-medium hover:bg-green-800"
                to={`/admin/events/event-management?date=${selectedDate.format("YYYY-MM-DD")}`}
              >
                Add Event
              </Link>
            ))}
        </div>
      </div>
      <div className="flex flex-col lg:flex-row gap-4">
        <div className="w-full min-w-0 lg:w-8/12 space-y-3">
          <div className="grid grid-cols-7 gap-px bg-neutral-200 border border-neutral-300">
            {weekDays.map((day) => (
              <div
                key={day}
                className="text-xs sm:text-sm text-neutral-600 font-medium text-center py-2 bg-white"
              >
                {day}
              </div>
            ))}
            {dates.map((d) => {
              let isToday = d.date.isSame(dayjs(), "day");
              let isSelected = selectedDate.isSame(d.date, "day");
              let isCurrentMonth = d.date.month() === selectedDate.month();

              return (
                <button
                  type="button"
                  key={d.date.format("YYYY-MM-DD")}
                  aria-pressed={isSelected}
                  aria-label={`${d.date.format("DD MMMM YYYY")}, ${d.events} bookings, ${d.blocks} holdings, ${d.cancelled} cancellations`}
                  className={`min-w-0 min-h-[5rem] sm:min-h-[5.5rem] flex flex-col justify-between text-left transition-colors cursor-pointer p-1 sm:p-1 ${
                    isSelected
                      ? "bg-green-100 outline -outline-offset-1 outline-green-900"
                      : !isCurrentMonth
                        ? "bg-neutral-100 text-neutral-500"
                        : "bg-white"
                  }   hover:bg-green-50 focus-visible:outline-2 focus-visible:outline-green-900`}
                  onClick={() => handleDate(d)}
                >
                  <div className="text-xs sm:text-sm font-medium flex gap-1 items-center justify-between w-full">
                    <div>{d.date.date()}</div>

                    {isToday && (
                      <CalendarCheck weight="fill" className="text-green-900" />
                    )}
                  </div>

                  {datesLoading ? (
                    <Spinner className="self-end animate-spin" />
                  ) : (
                    <div className="space-y-1 w-full">
                      {d.events !== 0 && (
                        <div className="text-[.75rem] break-words text-green-800 bg-green-100 px-1 font-medium self-end">{`${d.events} Booking`}</div>
                      )}
                      {d.blocks !== 0 && (
                        <div className="text-[.75rem] break-words text-blue-800 bg-blue-100 px-1 font-medium self-end">
                          {`${d.blocks} Holdings`}
                        </div>
                      )}
                      {d.cancelled !== 0 && (
                        <div className="text-[.75rem] break-words text-red-800 bg-red-100 px-1 font-medium self-end">
                          {`${d.cancelled} Cancellation`}
                        </div>
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
        <EventDetails
          dateDetails={dateDetails}
          refetchData={refetchData}
          fetchEvents={fetchEvents}
          loading={detailsLoading}
          pastRestricted={pastRestricted}
          canBook={canBook}
          canBlock={canBlock}
          onBlock={() => !pastRestricted && setBlockModal(true)}
        />
      </div>
      {blockModal &&
        !pastRestricted &&
        createPortal(
          <div className="fixed inset-0 bg-black/30 flex justify-center items-center z-100">
            <BlockModal
              setModal={setBlockModal}
              dateDetails={dateDetails}
              fetchEvents={fetchEvents}
              refetch={refetchData}
            />
          </div>,
          document.getElementById("modal--event"),
        )}
      {eventDelete.modal && (
        <CustomModal
          stat={eventDelete.modalButtonStat}
          cancelModal={eventDelete.cancelModal}
          deleteEvent={eventDelete.deleteEvent}
          event={eventDelete.deleteData}
        />
      )}
    </section>
  );
};

export default Events;
