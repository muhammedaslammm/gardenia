import { apiRequest } from "../utils/api";
import { useState } from "react";

const useFolderAPI = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);


  const createFolder = async (folder_name) => {
    setLoading(true);
    setError(null);

    try {
      const data = await apiRequest(`/api/gallery-folders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ folder_name }),
      });
      
      return data;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const deleteFolder = async (id) => {
    setError(null);

    try {
      const data = await apiRequest(`/api/gallery-folders/${id}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
      });
      
      return data;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  return { createFolder, deleteFolder, loading, error };
};

export default useFolderAPI;
