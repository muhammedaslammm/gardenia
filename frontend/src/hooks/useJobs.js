import { apiRequest } from "../utils/api";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

export default function useJobs() {
  const [jobs, setJobs] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);
  const request = useRef(null);
  const retry = useCallback(async () => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setError("");
    try {
      const data = await apiRequest("/api/jobs", { signal: controller.signal });
      if (!Array.isArray(data.jobs)) throw new Error("Invalid jobs response.");
      if (!controller.signal.aborted) setJobs(data.jobs);
    } catch (err) {
      if (!controller.signal.aborted) setError(err.message);
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, []);
  useEffect(() => {
    retry();
    return () => request.current?.abort();
  }, [retry]);
  const mutate = async (method, id, body) => {
    if (busy.current) return false;
    busy.current = true;
    setSaving(true);
    try {
      const data = await apiRequest(`/api/jobs${id ? `/${id}` : ""}`, {
        method,
        body,
      });
      if (!Array.isArray(data.jobs))
        throw new Error("Unexpected response. Refresh before retrying.");
      setJobs(data.jobs);
      toast.success(data.message);
      return true;
    } finally {
      busy.current = false;
      setSaving(false);
    }
  };
  return { jobs, error, loading, retry, saving, mutate };
}
