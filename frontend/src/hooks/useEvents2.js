import { useEffect, useState, useRef } from "react";
import { toast } from "sonner";
import { useNavigate, useSearchParams } from "react-router-dom";
import dayjs from "dayjs";
import { useForm } from "react-hook-form";
import { apiRequest, ApiError } from "../utils/api";

const istTime = (value) =>
  new Date(new Date(value).getTime() + 330 * 60000).toISOString().slice(11, 16);
const istTimestamp = (date, time) => `${date}T${time}:00+05:30`;

const useEvents2 = (eventId = null) => {
  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    setError,
    formState: { dirtyFields, errors },
  } = useForm({
    defaultValues: {
      booking_number: "",
      stage: "",
      event: "",
      event_name: "",
      start_time: "",
      end_time: "",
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
  const [crossedMidnight, setCrossedMidnight] = useState(null);
  const [stat, setStat] = useState("idle");
  const submitting = useRef(false);
  const [confirmation, setConfirmation] = useState(null);
  const pending = useRef(null);

  const cancelConfirmation = () => {
    if (submitting.current) return;
    pending.current = null;
    setConfirmation(null);
  };

  const confirmBooking = async () => {
    if (submitting.current || !pending.current) return;
    const request = pending.current;
    submitting.current = true;
    setStat("loading");
    setConfirmation((previous) => ({ ...previous, error: "" }));
    try {
      const result = await apiRequest(request.path, {
        method: request.method,
        body: { ...request.body, confirm_block_removal: true },
      });
      pending.current = null;
      setConfirmation(null);
      toast.success(result.message);
      navigate(eventId ? `/admin/events/${eventId}` : "/admin/events");
    } catch (error) {
      // Require a fresh availability check after a failed write; do not retry blindly.
      pending.current = null;
      setConfirmation((previous) => ({
        ...previous,
        error: error.message || "Failed to save the event.",
      }));
    } finally {
      submitting.current = false;
      setStat("idle");
    }
  };

  const navigate = useNavigate();

  useEffect(() => {
    const getData = async () => {
      try {
        const result = await apiRequest(`/api/event-dates?date=${date}`);
        setDateInfo(result.date_result);
      } catch (error) {
        toast.error(error.message);
      }
    };

    getData();
  }, []);

  useEffect(() => {
    const getUpdateInfo = async () => {
      try {
        const result = await apiRequest(`/api/events/${eventId}?date=${date}`);

        setCrossedMidnight(result.event.canEdit !== true);
        if (result.event.canEdit !== true) return;

        result.event.start_time = istTime(result.event.start_time);
        result.event.end_time = istTime(result.event.end_time);

        reset({
          ...result.event,
          total_amount: "",
          payment_type: "",
          paid_amount: "",
          payment_mode: "",
        });
      } catch (error) {
        toast.error(error.message);
        setCrossedMidnight(true);
      }
    };

    if (eventId) {
      getUpdateInfo();
    }
  }, []);

  const submitEvent = async (values) => {
    if (submitting.current || pending.current || confirmation) return;
    submitting.current = true;
    values = { ...values };
    let toastId;
    let retryUpdateData = null;

    try {
      if (!eventId) {
        if (!Number(values.paid_amount)) {
          values.payment_type = "";
          values.payment_mode = "";
        }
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

        values.start_time = istTimestamp(date, values.start_time);

        values.end_time = istTimestamp(date, values.end_time);

        values.date = date;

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
            updateData[key] = istTimestamp(date, values[key]);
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
          if (toastId) toast.dismiss(toastId);
          pending.current = {
            path: eventId
              ? `/api/events/${eventId}?date=${date}`
              : "/api/events",
            method: eventId ? "PATCH" : "POST",
            body: { ...(eventId ? retryUpdateData : values) },
          };
          setConfirmation({
            blocks: error.data.blocksToRemove || [],
            error: "",
          });
          return;
        }

        if (
          !eventId &&
          error.status === 409 &&
          /booking number already taken/i.test(error.message)
        ) {
          setError("booking_number", {
            type: "manual",
            message: error.message,
          });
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
    register,
    control,
    watch,
    handleSubmit,
    errors,
    submitEvent,
    stat,
    crossedMidnight,
    confirmation,
    confirmBooking,
    cancelConfirmation,
  };
};

export default useEvents2;
