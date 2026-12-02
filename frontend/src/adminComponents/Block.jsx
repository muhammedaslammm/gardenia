import { staffPastDate, pastDateMessage } from "../utils/pastDatePolicy";
import { useContext } from "react";
import { AuthContext } from "../contexts/AuthContext";
import { apiRequest } from "../utils/api";
import { useState, useRef } from "react";
import dayjs from "dayjs";
import { Trash, Spinner } from "phosphor-react";
import { toast } from "sonner";

const Block = ({
  id,
  name,
  phone,
  stage,
  start,
  end,
  refetch,
  fetchEvents,
  close,
}) => {
  const { user } = useContext(AuthContext);
  const restricted = staffPastDate(
    user?.role,
    new Date(+new Date(start) + 330 * 60000).toISOString().slice(0, 10),
  );
  const [loading, setLoading] = useState(false);
  const submitting = useRef(false);
  const deleteBlock = async () => {
    if (restricted || submitting.current) return;
    submitting.current = true;
    setLoading(true);
    try {
      const data = await apiRequest(`/api/admin/block/${id}`, {
        method: "DELETE",
        credentials: "include",
      });

      toast.success(data.message);
      fetchEvents();
      refetch();
      close();
    } catch (err) {
      toast.error(err.message);
      console.log(err.message);
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  };
  return (
    <div className="bg-[#dbfeee] text-blue-900 flex flex-col gap-4 p-4">
      <div className="flex justify-between items-center gap-1">
        <div>
          Client <span className="font-medium">{name}</span> has blocked the{" "}
          <span className="font-medium capitalize">
            {stage.replace("_", " ")}
          </span>{" "}
          on this date from{" "}
          <span className="font-medium">{dayjs(start).format("hh:mm a")}</span>{" "}
          to <span className="font-medium">{dayjs(end).format("hh:mm a")}</span>
          . Proceed only after verification.
        </div>
        <button
          type="button"
          aria-label="Delete block"
          disabled={loading || restricted}
          title={restricted ? pastDateMessage : undefined}
          onClick={deleteBlock}
          className="shrink-0 p-2 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {loading ? (
            <Spinner className="w-5 h-5 animate-spin" />
          ) : (
            <Trash
              className="w-5 h-5 hover:text-red-700 cursor-pointer"
              weight="regular"
            />
          )}
        </button>
      </div>
      <div className="normal-case">
        Contact : <span className="font-medium">{phone}</span>
      </div>
    </div>
  );
};

export default Block;
