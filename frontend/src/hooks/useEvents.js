import { useState, useEffect, useRef } from "react";
import generateDateObjects from "../utils/generateDateObjects.js";
import { toast } from "sonner";
import dayjs from "dayjs";
import { apiRequest } from "../utils/api";

const useEvents = () => {
  const [eventDates, setEventDates] = useState([]);

  const [selectedDate, setselectedDate] = useState(() => {
    let selected_date = localStorage.getItem("selected_date");
    return selected_date ? dayjs(selected_date) : dayjs();
  });

  const [year, setYear] = useState(selectedDate.year());
  const [month, setMonth] = useState(selectedDate.month());
  const [selectedDateDetails, setselectedDateDetails] = useState({});

  const dates = generateDateObjects(year, month, eventDates);

  const [modal, setModal] = useState(false);
  const [modalButtonStat, setModalButtonStat] = useState("idle");
  const deleting = useRef(false);
  const [deleteData, setDeleteData] = useState({});

  const [datesLoading, setDatesLoading] = useState(false);
  const [detailsLoading, setDetailsLoading] = useState(false);

  useEffect(() => {
    localStorage.setItem("selected_date", selectedDate.format("YYYY-MM-DD"));
  }, [selectedDate]);

  useEffect(() => {
    fetchEvents();
  }, [month, year]);

  const fetchEvents = async () => {
    try {
      setDatesLoading(true);

      const result = await apiRequest(
        `/api/event-dates?month=${month + 1}&year=${year}`,
      );

      setEventDates(result.dates);
    } catch (error) {
      console.error(error.message);
      toast.error("Events failed to load.");
    } finally {
      setDatesLoading(false);
    }
  };

  useEffect(() => {
    setMonth(selectedDate.month());
    setYear(selectedDate.year());
    getDateDetails();
  }, [selectedDate]);

  const getDateDetails = async () => {
    try {
      setDetailsLoading(true);

      const result = await apiRequest(
        `/api/events-dates/${dayjs(selectedDate).format("YYYY-MM-DD")}`,
      );

      const data = result.data;

      const details = {
        date: data?.date ? dayjs(data.date) : dayjs(selectedDate),
        events: data?.events || [],
        blocks: data?.blocks || [],
        mainhall_stat: data?.mainhall_stat ?? 1,
        minihall_stat: data?.minihall_stat ?? 1,
        mainhall_block_stat: data?.mainhall_block_stat ?? 1,
        minihall_block_stat: data?.minihall_block_stat ?? 1,
      };

      setselectedDateDetails(details);
    } catch (error) {
      console.error(error.message);
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleDate = (d) => {
    setYear(d.date.year());
    setMonth(d.date.month());
    setselectedDate(d.date);
  };

  const incrementMonth = () => {
    setselectedDate((prev) => prev.add(1, "month"));
  };

  const decrementMonth = () => {
    setselectedDate((prev) => prev.subtract(1, "month"));
  };

  const showModal = (event) => {
    setDeleteData(event);
    setModal(true);
  };

  const cancelModal = () => {
    if (deleting.current) return;
    setDeleteData({});
    setModal(false);
  };

  const deleteEvent = async (id) => {
    if (deleting.current) return;
    deleting.current = true;
    try {
      setModalButtonStat("loading");

      await apiRequest(`/api/events/${id}`, {
        method: "DELETE",
      });

      setModal(false);
      toast.success("Event Successfully Deleted");

      setEventDates((prev) => prev.filter((event) => event._id !== id));
    } catch (error) {
      toast.error("Failed to Delete the event");
      console.error(error.message);
    } finally {
      deleting.current = false;
      setModalButtonStat("idle");
    }
  };

  return {
    dates,
    datesLoading,
    detailsLoading,
    selectedDate,
    setselectedDate,
    handleDate,
    date: {
      month,
      year,
      setMonth,
      setYear,
    },
    month: {
      incrementMonth,
      decrementMonth,
    },
    dateDetails: selectedDateDetails,
    refetchData: getDateDetails,
    fetchEvents,
    eventDelete: {
      modal,
      showModal,
      modalButtonStat,
      cancelModal,
      deleteEvent,
      deleteData,
    },
  };
};

export default useEvents;
