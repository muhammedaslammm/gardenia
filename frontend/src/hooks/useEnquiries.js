import { apiRequest } from "../utils/api";
import { toast } from "sonner";
import { useEffect, useRef, useState } from "react";

const useEnquiries = () => {
  let [enquiries, setEnquiries] = useState(null);
  let [sort, setSort] = useState("all");
  let [sortedResult, setSortedResult] = useState(null);
  let [updateId, setUpdateId] = useState(null);


  useEffect(() => {
    let getEnquiries = async () => {
      try {
        const result = await apiRequest(`/api/enquiries?filter=all`, {
          method: "GET",
          credentials: "include",
        });
      
        setEnquiries(result.enquiries);
      } catch (error) {
        toast.error(error.message);
      }
    };
    getEnquiries();
  }, []);

  useEffect(() => {
    let result = [];
    switch (sort) {
      case "all":
        result = [...(enquiries || [])];
        break;
      case "read":
        result = (enquiries || []).filter((e) => e.read);
        break;
      case "un-read":
        result = (enquiries || []).filter((e) => !e.read);
        break;
      default:
        break;
    }
    setSortedResult(result);
  }, [enquiries, sort]);

  const debounce = useRef(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!query.trim()) return;
    if (debounce.current) clearTimeout(debounce.current);
    debounce.current = setTimeout(async () => {
      try {
        const result = await apiRequest(
          `/api/enquiries?filter=all&query=${encodeURIComponent(query)}`,
          {
            method: "GET",
            credentials: "include",
          },
        );
      
        setSortedResult(result.enquiries);
      } catch (error) {
        toast.error(error.message);
      }
    }, 1000);
  }, [query]);

  const handleSort = (e) => {
    setSort(e.target.value);
  };

  const handleRead = async (id, value) => {
    try {
      setUpdateId(id);
      const result = await apiRequest(`/api/enquiries/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ read: value }),
        credentials: "include",
      });
      setUpdateId(null);
      
      setEnquiries((prev) =>
        prev.map((enq) => (enq._id === id ? result.updated_enquiry : enq)),
      );
    } catch (error) {
      toast.error(error.message);
    } finally {
      setUpdateId(null);
    }
  };

  return { query, setQuery, sortedResult, handleRead, updateId, handleSort };
};

export default useEnquiries;
