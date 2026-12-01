import { apiRequest } from "../utils/api";
import { FolderPlus } from "phosphor-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import GalleryGroupModal from "./modals/GalleryFolderModal";
import GalleryFolder from "./GalleryFolder";

const Gallery = () => {
  let [folders, setFolders] = useState(null);
  const [error, setError] = useState("");
  let [showModal, setShowModal] = useState(false);

  useEffect(() => {
    fetchFolders();
  }, []);

  let fetchFolders = async () => {
    setError("");
    try {
      const data = await apiRequest(`/api/gallery-folders`, {
        method: "GET",
        credentials: "include",
      });

      setFolders(data.folders);
    } catch (error) {
      setError(error.message);
    }
  };

  if (error)
    return (
      <div role="alert" className="p-4 border border-neutral-200">
        {error}{" "}
        <button className="underline" onClick={fetchFolders}>
          Retry
        </button>
      </div>
    );
  if (folders === null)
    return (
      <div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 animate-pulse">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="h-48 bg-neutral-200" />
          ))}
        </div>
      </div>
    );
  return (
    <main className="flex flex-col gap-4">
      <h1>Gallery Folders</h1>
      <div>
        <h1 className="text-xl font-semibold">Manage Gallery Folders</h1>
        <p className="text-sm text-neutral-600">
          Organize gallery folders and manage the images displayed on your
          website.
        </p>
      </div>
      {folders && (
        <div className="container">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
            <button
              type="button"
              onClick={() => setShowModal(true)}
              className="h-48 border border-dashed border-green-900/40 bg-green-50 hover:bg-green-100 transition-colors flex flex-col items-center justify-center gap-2 p-4 text-green-900 font--inter-tight cursor-pointer"
            >
              <FolderPlus size={36} weight="regular" />
              <span className="font-semibold">Add New Folder</span>
              <span className="text-xs text-neutral-600">
                Organize gallery images
              </span>
            </button>
            {folders.map((folder) => (
              <GalleryFolder
                key={folder._id}
                data={folder}
                refetch={fetchFolders}
              />
            ))}
          </div>
        </div>
      )}

      {/* Modal Portal */}
      {showModal &&
        createPortal(
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-100">
            <GalleryGroupModal setModal={setShowModal} refetch={fetchFolders} />
          </div>,
          document.getElementById("modal--gallery"),
        )}
    </main>
  );
};

export default Gallery;
