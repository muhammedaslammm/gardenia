import { apiRequest } from "../../utils/api";
import { Spinner, X } from "phosphor-react";
import { useForm } from "react-hook-form";
import dayjs from "dayjs";
import ModalLabel from "./ModalLabel";
import { toast } from "sonner";
import { useState, useRef } from "react";

const BlockModal = ({ setModal, dateDetails, fetchEvents, refetch }) => {
  const [loading, setLoading] = useState(false);
  const submitting = useRef(false);
  let { date } = dateDetails;
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({ defaultValues: { stage: "" } });

  date = dayjs(date).format("YYYY-MM-DD");
  let start_time = watch("start_time");

  const formSubmit = async (values) => {
    if (submitting.current) return;
    submitting.current = true;
    try {
      setLoading(true);
      values.start_time = dayjs(
        `${date} ${values.start_time}`,
        "YYYY-MM-DD HH:mm",
      ).format();
      values.end_time = dayjs(`${date} ${values.end_time}`, "YYYY-MM-DD HH:mm");
      const result = await apiRequest(`/api/admin/block`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ ...values, date }),
      });

      setModal(false);
      toast.success(result.message);
      fetchEvents(); //get data of whole month
      refetch(); // get data of the date
    } catch (error) {
      toast.error(error.message || "Event Blocking Failed");
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  };

  return (
    <div className="w-[40rem] max-w-[95vw] max-h-[90vh] overflow-y-auto bg-white py-4 px-6 mb-[2rem] font--inter-tight">
      <div className="flex justify-between items-center">
        <div className="font--dm-serif-display font-medium text-[1.6rem]">
          Block day for an Event
        </div>
        <button
          type="button"
          aria-label="Close"
          disabled={loading}
          onClick={() => {
            if (!submitting.current) setModal(false);
          }}
          className="cursor-pointer"
        >
          <X className="w-[1.3rem] h-[1.3rem] text-red-700" weight="bold" />
        </button>
      </div>
      <div className="space-y-6">
        <p>
          Reserve a time slot for a potential event on{" "}
          {dayjs(date).format("DD MMMM YYYY")}.
        </p>
        <form
          className="flex flex-col gap-6"
          onSubmit={handleSubmit(formSubmit)}
        >
          <fieldset disabled={loading} className="min-w-0 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="w-full min-w-0 space-y-1">
                <ModalLabel title="Stage" error={errors.stage} />
                <select
                  className="modal--input w-full min-w-0 cursor-pointer"
                  {...register("stage", { required: true })}
                >
                  <option value="" disabled>
                    Select Stage
                  </option>
                  <option
                    value="main_hall"
                    disabled={dateDetails.mainhall_block_stat === 0}
                  >
                    Main Hall
                  </option>
                  <option
                    value="mini_hall"
                    disabled={dateDetails.minihall_block_stat === 0}
                  >
                    Mini Hall
                  </option>
                </select>
              </div>
              <div className="w-full min-w-0 space-y-1">
                <ModalLabel
                  title="Requester Name"
                  error={errors.requester_name}
                />
                <input
                  type="text"
                  className="modal--input w-full min-w-0"
                  {...register("requester_name", { required: true })}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="w-full min-w-0 space-y-1">
                <ModalLabel title="Start Time" error={errors.start_time} />
                <input
                  type="time"
                  className="modal--input w-full min-w-0"
                  {...register("start_time", { required: true })}
                />
              </div>
              <div className="w-full min-w-0 space-y-1">
                <ModalLabel title="End Time" error={errors.end_time} />
                <input
                  type="time"
                  className="modal--input w-full min-w-0"
                  {...register("end_time", {
                    required: true,
                    validate: (v) => !start_time || v > start_time,
                  })}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="w-full min-w-0 space-y-1">
                <ModalLabel
                  title="Phone Number 1"
                  error={errors.phone_number_1}
                />
                <input
                  type="tel"
                  className="modal--input w-full min-w-0"
                  {...register("phone_number_1", {
                    required: true,
                    pattern: { value: /^[0-9]{10}$/ },
                  })}
                />
              </div>
              <div className="w-full min-w-0 space-y-1">
                <ModalLabel
                  title="Phone Number 2"
                  error={errors.phone_number_2}
                />
                <input
                  type="tel"
                  className="modal--input w-full min-w-0"
                  {...register("phone_number_2", {
                    validate: (v) =>
                      !v || /^[0-9]{10}$/.test(v) || "Must have 10 digits",
                  })}
                />
              </div>
            </div>
          </fieldset>
          <div className="flex gap-3 mt-2">
            <button
              type="button"
              disabled={loading}
              className="border border-neutral-400 px-4 py-2 cursor-pointer disabled:opacity-80"
              onClick={() => {
                if (!submitting.current) setModal(false);
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-green-900 text-white font-semibold py-2 hover:bg-green-800 transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-80"
            >
              {loading ? (
                <span className="flex justify-center items-center gap-2">
                  Adding Block <Spinner className="animate-spin w-6 h-6" />
                </span>
              ) : (
                "Add Block"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default BlockModal;
