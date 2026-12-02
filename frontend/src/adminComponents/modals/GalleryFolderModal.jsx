import { X } from "phosphor-react";
import { useRef, useState } from "react";
import ButtonLoading from "./ButtonLoading";
import { toast } from "sonner";
import useFolderAPI from "../../hooks/useFolderAPI.js";

const GalleryFolderModal = ({ setModal, refetch }) => {
  const busy = useRef(false);
  const [folderName, setFolderName] = useState("");
  const [folderError, setFolderError] = useState("");
  const { createFolder, loading } = useFolderAPI();

  const validateFolderName = (name) => {
    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      return "At least 2 characters required";
    }
    return "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (busy.current) return;

    const validationError = validateFolderName(folderName);
    if (validationError) {
      setFolderError(validationError);
      return;
    }

    busy.current = true;
    try {
      let response = await createFolder(folderName.trim());
      toast.success(response.message || "Folder successfully created");
      setModal(false);
      refetch();
    } catch (err) {
      toast.error(err.message || "Failed to create folder");
      setFolderError(err.message);
    } finally {
      busy.current = false;
    }
  };

  return (
    <div className="w-[40rem] max-w-[95vw] max-h-[90vh] overflow-y-auto bg-white py-4 px-6 mb-[2rem] font--inter-tight">
      <div className="flex justify-between items-center gap-3">
        <h2 className="text-[1.6rem] font-medium font--dm-serif-display">
          Create a New Folder
        </h2>
        <button
          type="button"
          aria-label="Close"
          disabled={loading}
          onClick={() => {
            if (!busy.current) setModal(false);
          }}
        >
          <X className="w-[1.3rem] h-[1.3rem] text-red-700 cursor-pointer disabled:cursor-not-allowed" />
        </button>
      </div>
      <div className="space-y-6">
        <p>Create a folder to organize images in the public gallery.</p>
        <form className="flex flex-col gap-6" onSubmit={handleSubmit}>
          <div className="flex flex-col gap-1">
            <label htmlFor="gallery-folder-name">Folder Name</label>
            <input
              id="gallery-folder-name"
              type="text"
              disabled={loading}
              value={folderName}
              onChange={(e) => {
                setFolderName(e.target.value);
                setFolderError("");
              }}
              placeholder="Enter folder name"
              className="w-full bg-white text-sm border border-neutral-300 outline-none focus:border-green-900 focus:ring-1 focus:ring-green-900 p-2.5"
              autoFocus
            />
            <p className="text-sm text-neutral-600">
              Use a unique, descriptive name with at least 2 characters.
            </p>
            {folderError && (
              <p role="alert" className="text-sm text-red-700">
                {folderError}
              </p>
            )}
          </div>
          <div className="flex gap-3 mt-2">
            <button
              type="button"
              disabled={loading}
              className="border border-neutral-400 px-4 py-2 cursor-pointer disabled:opacity-80 disabled:cursor-not-allowed"
              onClick={() => {
                if (!busy.current) setModal(false);
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-green-900 text-white font-semibold py-2 hover:bg-green-800 transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-80"
            >
              {loading ? <ButtonLoading /> : "Create Folder"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
export default GalleryFolderModal;
