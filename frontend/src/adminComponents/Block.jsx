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
  const BACKEND_URL = import.meta.env.VITE_BACKEND_URL;
  const [loading, setLoading] = useState(false);
  const submitting = useRef(false);
  const deleteBlock = async () => {
    if (submitting.current) return;
    submitting.current = true;
    setLoading(true);
    try {
      let res = await fetch(`${BACKEND_URL}/api/admin/block/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      let data = await res.json();
      if (!res.ok) throw new Error(data.message);
      toast.success(data.message);
      fetchEvents();
      refetch();
      close();
    } catch (err) {
      toast.error("Something Went Wrong");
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
        <button type="button" aria-label="Delete block" disabled={loading} onClick={deleteBlock} className="shrink-0 disabled:opacity-60 disabled:cursor-not-allowed">
          {loading ? <Spinner className="w-[2.5rem] h-[2.5rem] animate-spin" /> : <Trash className="w-[2.5rem] h-[2.5rem] hover:text-red-700 cursor-pointer" weight="regular" />}
        </button>
      </div>
      <div className="normal-case">
        Contact : <span className="font-medium">{phone}</span>
      </div>
    </div>
  );
};

export default Block;
