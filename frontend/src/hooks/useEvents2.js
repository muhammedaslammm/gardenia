import { useEffect, useState, useRef } from "react";
import { toast } from "sonner";
import { useNavigate, useSearchParams } from "react-router-dom";
import dayjs from "dayjs";
import { useForm } from "react-hook-form";
import { apiRequest, ApiError } from "../utils/api";

const useEvents2 = (eventId = null) => {
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setError,
    setValue,
    formState: { dirtyFields, errors },
  } = useForm({
    defaultValues: {
      booking_number: "",
      stage: "",
      event: "",
      event_name: "",
      start_time: "",
      end_time: "",
      before_buffer_hours: 2,
      after_buffer_hours: 2,
      booker_name: "",
      address: "",
      phone_number_1: "",
      phone_number_2: "",
      total_amount: "",
      payment_type: "",
      payment_mode: "",
      paid_amount: "",
    },
  });

  const [searchParams] = useSearchParams();
  const date = dayjs(searchParams.get("date")).format("YYYY-MM-DD");

  const [dateInfo, setDateInfo] = useState(null);
  const [bookingSettings, setBookingSettings] = useState(null);
  const selectedStage = watch("stage");
  const [cancelledEvents, setCancelledEvents] = useState(null);
  const [selected, setSelected] = useState(null);
  const [crossedMidnight, setCrossedMidnight] = useState(null);
  const [stat, setStat] = useState("idle");
  const submitting = useRef(false);

  const navigate = useNavigate();

  useEffect(() => {
    const loadBookingSettings = async () => {
      try {
        const result = await apiRequest("/api/booking-settings");
        setBookingSettings(result.hallBuffers);
      } catch (error) {
        console.error("Booking settings load failed:", error.message);
        toast.error("Could not load default booking buffers.");
      }
    };
    loadBookingSettings();
  }, []);

  useEffect(() => {
    if (eventId || !selectedStage || !bookingSettings?.[selectedStage]) return;

    const defaults = bookingSettings[selectedStage];
    setValue("before_buffer_hours", (defaults.beforeMinutes ?? 120) / 60, {
      shouldDirty: false,
    });
    setValue("after_buffer_hours", (defaults.afterMinutes ?? 120) / 60, {
      shouldDirty: false,
    });
  }, [selectedStage, bookingSettings, eventId, setValue]);

  useEffect(() => {
    const getData = async () => {
      try {
        const result = await apiRequest(`/api/event-dates?date=${date}`);
        setDateInfo(result.date_result);
      } catch (error) {
        console.log("event management fetch error:", error.message);
      }
    };

    getData();
  }, []);

  useEffect(() => {
    if (!eventId) {
      const getCancelledEvents = async () => {
        try {
          const result = await apiRequest("/api/events/cancel");
          setCancelledEvents(result.events);
        } catch (error) {
          console.log(error.message);
        }
      };

      getCancelledEvents();
    }
  }, []);

  useEffect(() => {
    const getUpdateInfo = async () => {
      try {
        const result = await apiRequest(`/api/events/${eventId}?date=${date}`);

        setCrossedMidnight(false);

        result.event.start_time = dayjs(result.event.start_time).format(
          "HH:mm",
        );
        result.event.end_time = dayjs(result.event.end_time).format("HH:mm");

        reset({
          ...result.event,
          before_buffer_hours:
            Number(result.event.before_buffer_minutes ?? 120) / 60,
          after_buffer_hours:
            Number(result.event.after_buffer_minutes ?? 120) / 60,
          total_amount: "",
          payment_type: "",
          paid_amount: "",
          payment_mode: "",
        });
      } catch (error) {
        console.log("error:", error.message);
      }
    };

    if (eventId) {
      getUpdateInfo();
    }
  }, []);

  const submitEvent = async (values) => {
    if (submitting.current) return;
    submitting.current = true;
    let toastId;
    let retryUpdateData = null;

    try {
      if (!eventId) {
        if (!Number(values.paid_amount)) { values.payment_type = ""; values.payment_mode = ""; }
        const { total_amount, payment_type, paid_amount } = values;

        if (
          payment_type === "full" &&
          Number(paid_amount) !== Number(total_amount)
        ) {
          setError("paid_amount", {
            type: "required",
            message: "error",
          });

          toast.warning(
            "Paid amount and Total amount should be same under payment type full",
          );
          return;
        }

        if (Number(paid_amount) > Number(total_amount)) {
          setError("paid_amount", {
            type: "required",
            message: "error",
          });

          toast.warning("Paid amount cannot be more than total amount");
          return;
        }

        values.start_time = dayjs(
          `${date} ${values.start_time}`,
          "YYYY-MM-DD HH:mm",
        ).format();

        values.end_time = dayjs(
          `${date} ${values.end_time}`,
          "YYYY-MM-DD HH:mm",
        ).format();

        values.date = date;

        if (selected) {
          values.selected = selected.event._id;
        }

        setStat("loading");

        toastId = toast.loading(
          "This may take a few seconds. Do not refresh or leave the page.",
          { icon: null },
        );

        const result = await apiRequest("/api/events", {
          method: "POST",
          body: values,
        });

        toast.success(result.message, { id: toastId });
        navigate("/admin/events");
      } else {
        const updateData = {};
        let hasChanges = false;

        for (const key in dirtyFields) {
          hasChanges = true;

          if (key === "start_time" || key === "end_time") {
            updateData[key] = dayjs(
              `${date} ${values[key]}`,
              "YYYY-MM-DD HH:mm",
            ).format();
          } else {
            updateData[key] = values[key];
          }
        }

        if (!hasChanges) {
          toast.warning(
            "Update Dismissed : No fields found with an updated value.",
          );
          return;
        }

        retryUpdateData = updateData;
        setStat("loading");

        toastId = toast.loading(
          "This may take a few seconds. Do not refresh or leave the page.",
          { icon: null },
        );

        const result = await apiRequest(`/api/events/${eventId}?date=${date}`, {
          method: "PATCH",
          body: updateData,
        });

        toast.success(result.message, { id: toastId });
        navigate(`/admin/events/${eventId}`);
      }
    } catch (error) {
      if (error instanceof ApiError) {
        if (
          error.status === 409 &&
          error.data?.code === "BLOCK_REMOVAL_CONFIRMATION_REQUIRED"
        ) {
          const blockLines = (error.data.blocksToRemove || []).map((block) => {
            const hall = (block.stage || "").replaceAll("_", " ");
            const start = dayjs(block.start_time).format("h:mm A");
            const end = dayjs(block.end_time).format("h:mm A");
            return `• ${hall}: ${block.requester_name || "Unnamed requester"} (${start} - ${end})`;
          });
          const confirmationMessage = [
            error.message,
            "",
            ...blockLines,
            "",
            "The block(s) listed above will be permanently deleted if you continue.",
          ].join("\n");

          if (!window.confirm(confirmationMessage)) {
            if (toastId) toast.dismiss(toastId);
            return;
          }

          try {
            const result = eventId
              ? await apiRequest(`/api/events/${eventId}?date=${date}`, {
                  method: "PATCH",
                  body: { ...retryUpdateData, confirm_block_removal: true },
                })
              : await apiRequest("/api/events", {
                  method: "POST",
                  body: { ...values, confirm_block_removal: true },
                });
            toast.success(result.message, { id: toastId });
            navigate(eventId ? `/admin/events/${eventId}` : "/admin/events");
            return;
          } catch (confirmationError) {
            toast.error(
              confirmationError.message || "Booking creation failed.",
              {
                id: toastId,
              },
            );
            return;
          }
        }

        if (!eventId && error.status === 400) {
          setError("payment_type", {
            type: "manual",
            message: error.message || "Failed : Detected payment type error",
          });

          toast.warning(error.message, { id: toastId });
          return;
        }

        if (!eventId && error.status === 409) {
          setError("booking_number", {
            type: "manual",
            message: "Booking number already taken",
          });

          toast.warning(error.message, { id: toastId });
          return;
        }

        if (eventId && error.status === 401) {
          toast.error(
            "Event Updation Restricted : Failed to authenticate the user.",
            { id: toastId },
          );
          return navigate("/admin-login");
        }

        if (eventId && error.status === 404) {
          toast.warning(error.message, { id: toastId });
          return;
        }

        if (eventId && (error.status === 409 || error.status === 403)) {
          toast.error(error.message, { id: toastId });
          return;
        }
      }

      console.log("create or update error:", error.message);

      if (toastId) {
        toast.error(error.message || "Failed to save the event.", {
          id: toastId,
        });
      } else {
        toast.error("Failed to save the event.");
      }
    } finally {
      submitting.current = false;
      setStat("idle");
    }
  };

  return {
    dateInfo,
    reSchedule: {
      cancelledEvents,
      selected,
      setSelected,
    },
    register,
    watch,
    handleSubmit,
    errors,
    submitEvent,
    stat,
    crossedMidnight,
  };
};

export default useEvents2;
