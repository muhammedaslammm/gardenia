import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { apiRequest, ApiError } from "../utils/api";

const useEventData = (id) => {
  const [data, setData] = useState(null);
  const [cancelData, setCancelData] = useState(null);
  const [sourceData, setSourceData] = useState(null);
  const [dataLoading, setDataLoading] = useState(true);
  const [cancelDataLoading, setCancelDataLoading] = useState(false);

  const navigate = useNavigate();

  useEffect(() => {
    getEventData();
  }, [id]);

  useEffect(() => {
    if (data && data.cancelled) {
      getEventCancelData();
    }
  }, [data, id]);

  useEffect(() => {
    const getSourceDetail = async () => {
      try {
        const result = await apiRequest(`/api/events/${id}/source-detail`);

        setSourceData(result.source_data);
      } catch (error) {
        console.log(error.message);
      }
    };

    getSourceDetail();
  }, [id]);

  const getEventData = async () => {
    try {
      setDataLoading(true);

      const result = await apiRequest(`/api/events/${id}`);

      setData(result.event);
      console.log("event data:", result.event);
    } catch (error) {
      console.log(
        "event data fetch error in useEventData.js page:",
        error.message,
      );
      toast.error("Error : Attempt to Open Unknown Event");
      navigate("/admin/events");
    } finally {
      setDataLoading(false);
    }
  };

  const getEventCancelData = async () => {
    try {
      setCancelDataLoading(true);

      const result = await apiRequest(`/api/events/${id}/cancel`);

      console.log("cancel data:", result.data);
      setCancelData(result.data);
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        toast.error(error.message);
        setCancelData(null);
        return;
      }

      console.log(error.message);
    } finally {
      setCancelDataLoading(false);
    }
  };

  return {
    data,
    cancelData,
    dataLoading,
    cancelDataLoading,
    getEventData,
    sourceData,
  };
};

export default useEventData;
