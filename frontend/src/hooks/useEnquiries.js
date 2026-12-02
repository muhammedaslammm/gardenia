import { apiRequest } from "../utils/api";
import { toast } from "sonner";
import { useEffect, useMemo, useRef, useState } from "react";

const useEnquiries = () => {
  const [enquiries, setEnquiries] = useState([]);
  const [sort, setSort] = useState("all");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reload, setReload] = useState(0);
  const [updateId, setUpdateId] = useState(null);
  const updating = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    apiRequest("/api/enquiries?filter=all", { signal: controller.signal })
      .then(result => {
        if (!controller.signal.aborted) setEnquiries(result.enquiries);
      })
      .catch(err => {
        if (!controller.signal.aborted) setError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [reload]);

  const sortedResult = useMemo(() => {
    const term = query.trim().toLowerCase();
    return enquiries.filter(enq => {
      const matchesStatus = sort === "all" || (sort === "read" ? enq.read : !enq.read);
      return matchesStatus && (!term || String(enq.name ?? "").toLowerCase().includes(term) || String(enq.contact_number ?? "").includes(term));
    }).sort((a, b) => Number(Boolean(a.read)) - Number(Boolean(b.read)) || new Date(b.createdAt) - new Date(a.createdAt));
  }, [enquiries, sort, query]);

  const handleRead = async (id, read) => {
    if (updating.current) return;
    updating.current = true;
    setUpdateId(id);
    try {
      const result = await apiRequest(`/api/enquiries/${id}`, { method: "PATCH", body: { read } });
      setEnquiries(prev => prev.map(enq => enq._id === id ? result.updated_enquiry : enq));
    } catch (err) {
      toast.error(err.message);
      setReload(prev => prev + 1);
    } finally {
      updating.current = false;
      setUpdateId(null);
    }
  };

  return { query, setQuery, sort, setSort, sortedResult, handleRead, updateId, loading, error, retry: () => setReload(prev => prev + 1) };
};
export default useEnquiries;
