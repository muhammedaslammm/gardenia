import { staffPastDate, pastDateMessage } from "../utils/pastDatePolicy";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { CaretRight, Spinner } from "phosphor-react";
import GeneralData from "./form/GeneralData";
import ContactInfo from "./form/ContactInfo";
import PaymentInfo from "./form/PaymentInfo";

import useEvents2 from "../hooks/useEvents2";
import dayjs from "dayjs";
import getEventMessage from "../utils/getEventMessage.js";
import { useContext } from "react";
import { AuthContext } from "../contexts/AuthContext.jsx";
import { toast } from "sonner";

const EventManagement = () => {
  const [searchParams] = useSearchParams();
  let eventId = searchParams.get("event");
  let { user } = useContext(AuthContext);

  let {
    dateInfo,
    register,
    watch,
    handleSubmit,
    submitEvent,
    errors,
    stat,
    crossedMidnight,
  } = useEvents2(eventId);

  const pastRestricted = staffPastDate(user?.role, searchParams.get("date"));
  let date_string = dayjs(searchParams.get("date")).format("Do MMMM, YYYY");
  let message = getEventMessage(
    dateInfo?.mainhall_stat,
    dateInfo?.minihall_stat,
    dateInfo?.events || [],
  );

  let stage_stat = {
    main_hall: dateInfo?.mainhall_stat,
    mini_hall: dateInfo?.minihall_stat,
  };

  if (eventId && crossedMidnight === null)
    return (
      <div className="w-full h-[90vh] flex justify-center items-center">
        <div className="flex items-center gap-2 mb-[10rem]">
          Loading Data...{" "}
          <Spinner className="w-[1.3rem] h-[1.3rem] animate-spin" />
        </div>
      </div>
    );

  if (eventId && user && user.role === "staff" && crossedMidnight) {
    toast.error("Request Denied");
    return <Navigate to="/admin/events" />;
  }

  return (
    <main>
      <div className="text-[.9rem]">
        <Link to="/admin/events">Events</Link>
        <CaretRight className="inline-block w-4 h-4 mb-1 mx-1" />
        <span>Event Management</span>
      </div>
      <div className="mt-6 flex justify-between items-start">
        {/* title */}
        <div className="text-[1.4rem] font-medium">Create New Event</div>
        <div className="text-[1.2rem] font-medium">{date_string}</div>
      </div>
      {!eventId && (
        <div className="flex flex-col items-start gap-2 pt-4 pb-6 border-b border-neutral-400">
          {!dateInfo ? (
            <div className="animation--container w-[25rem] h-[2rem] !rounded-[0rem]">
              <div className="animation--mask animation--loading__effect"></div>
            </div>
          ) : (
            <div
              className="p-2 font-medium"
              style={{ color: message.color, backgroundColor: message.bg }}
            >
              {message.text}
            </div>
          )}
        </div>
      )}

      {pastRestricted && (
        <p className="text-sm text-neutral-600">{pastDateMessage}</p>
      )}
      <form
        className="flex flex-col gap-12 my-6"
        onSubmit={handleSubmit((values) => {
          if (!pastRestricted) return submitEvent(values);
        })}
      >
        <GeneralData
          stage_stat={stage_stat}
          register={register}
          errors={errors}
          watch={watch}
          eventId={eventId}
        />
        <ContactInfo register={register} errors={errors} />
        {!eventId && (
          <PaymentInfo
            register={register}
            errors={errors}
            id={eventId}
            watch={watch}
          />
        )}

        <button
          className="disabled:opacity-50 disabled:cursor-not-allowed w-1/6 self-end py-2 px-2 bg-green-800 text-white font-medium cursor-pointer "
          type="submit"
          disabled={stat === "loading" || pastRestricted}
          title={pastRestricted ? pastDateMessage : undefined}
        >
          {stat === "loading" ? (
            <div className="flex items-center justify-center gap-2">
              <div>{eventId ? "Updating" : "Creating"}</div>
              <Spinner className="w-[1.5rem] h-[1.5rem] animate-spin" />
            </div>
          ) : (
            <div>{eventId ? "Update Event" : "Create Event"}</div>
          )}
        </button>
      </form>
    </main>
  );
};

export default EventManagement;
