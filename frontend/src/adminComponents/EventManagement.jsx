import { staffPastDate, pastDateMessage } from "../utils/pastDatePolicy";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { CaretRight, Spinner } from "phosphor-react";
import GeneralData from "./form/GeneralData";
import ContactInfo from "./form/ContactInfo";
import PaymentInfo from "./form/PaymentInfo";
import BlockRemovalModal from "./modals/BlockRemovalModal";

import useEvents2 from "../hooks/useEvents2";
import dayjs from "dayjs";
import getEventMessage from "../utils/getEventMessage.js";
import { useContext } from "react";
import { AuthContext } from "../contexts/AuthContext.jsx";
import { toast } from "sonner";

const EventManagement = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  let eventId = searchParams.get("event");
  let { user } = useContext(AuthContext);

  let {
    dateInfo,
    register,
    watch,
    control,
    handleSubmit,
    submitEvent,
    errors,
    stat,
    crossedMidnight,
    confirmation,
    confirmBooking,
    cancelConfirmation,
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
    <main className="font--inter-tight">
      <div className="text-[.9rem]">
        <Link to="/admin/events">Events</Link>
        <CaretRight className="inline-block w-4 h-4 mb-1 mx-1" />
        <span>Event Management</span>
      </div>
      <div className="mt-6 flex flex-col lg:flex-row justify-between items-start gap-4 border-b border-neutral-300 pb-5">
        <div className="space-y-1">
          <h1 className="text-2xl font-medium">
            {eventId ? "Update Event" : "Create Event"}
          </h1>
          <p className="text-sm text-neutral-600">
            {eventId
              ? "Modify the booking and contact information."
              : "Enter the booking, customer and payment details."}
          </p>
          <p className="font-medium">{date_string}</p>
        </div>
        {!eventId && (
          <div className="w-full lg:max-w-[28rem] space-y-1">
            <p className="text-sm font-medium">
              Availability booking time window
            </p>
            {!dateInfo ? (
              <div className="animation--container w-full h-[2rem] !rounded-[0rem]">
                <div className="animation--mask animation--loading__effect" />
              </div>
            ) : (
              <div
                className="p-3 text-sm font-medium"
                style={{ color: message.color, backgroundColor: message.bg }}
              >
                {message.text}
              </div>
            )}
          </div>
        )}
      </div>
      {pastRestricted && (
        <p className="text-sm text-neutral-600">{pastDateMessage}</p>
      )}
      <form
        className="flex flex-col my-6"
        onSubmit={handleSubmit((values) => {
          if (!pastRestricted) return submitEvent(values);
        })}
      >
        <GeneralData
          control={control}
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

        <div className="flex justify-end gap-3 mt-5">
          <button
            type="button"
            onClick={() => navigate(-1)}
            disabled={stat === "loading"}
            className="border border-neutral-300 bg-white px-4 py-2 font-medium cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Cancel
          </button>
        <button
          className="disabled:opacity-50 disabled:cursor-not-allowed min-w-[9rem] py-2 px-2 bg-green-900 text-white font-medium cursor-pointer "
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
        </div>
      </form>
      {confirmation && (
        <BlockRemovalModal
          blocks={confirmation.blocks}
          error={confirmation.error}
          loading={stat === "loading"}
          onCancel={cancelConfirmation}
          onConfirm={confirmBooking}
        />
      )}
    </main>
  );
};

export default EventManagement;
