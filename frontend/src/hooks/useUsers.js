import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../utils/api";

const useUsers = () => {
  const [users, setUsers] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const getUsers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await apiRequest("/api/users");
      setUsers(result.users);
    } catch (error) {
      setError(error.message || "Unable to load users.");
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { getUsers(); }, [getUsers]);
  return { users, refetch: getUsers, error, loading };
};
export default useUsers;
