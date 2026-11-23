import { useEffect, useState } from "react";
import { apiRequest } from "../utils/api";

const useUsers = () => {
  const [users, setUsers] = useState(null);

  useEffect(() => {
    getUsers();
  }, []);

  const getUsers = async () => {
    try {
      const result = await apiRequest("/api/users");

      setUsers(result.users);
    } catch (error) {
      console.error("Fetching users failed:", error.message);
    }
  };

  return { users, refetch: getUsers };
};

export default useUsers;
