import { Folder, Trash } from "phosphor-react";
import { useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import useFolderAPI from "../hooks/useFolderAPI.js";
import GalleryImageDeleteModal from "./modals/GalleryImageDeleteModal";

const GalleryFolder = ({ data, refetch }) => {
  const { folder_name, count, _id } = data;
  const [confirm, setConfirm] = useState(false);
  const { deleteFolder } = useFolderAPI();
  const remove = async () => {
    try {
      return await deleteFolder(_id);
    } finally {
      await refetch();
    }
  };
  return (
    <div className="border border-neutral-200 bg-white flex flex-col h-48 font--inter-tight">
      <Link
        to={`/admin/gallery/${_id}`}
        className="flex flex-col flex-1 min-h-0 gap-2 p-4 hover:bg-green-50"
      >
        <Folder size={32} className="text-green-900" />
        <span className="font-medium break-words line-clamp-2">
          {folder_name}
        </span>
        <span className="text-sm text-neutral-600">
          {count} {count === 1 ? "image" : "images"}
        </span>
      </Link>
      <button
        type="button"
        onClick={() => setConfirm(true)}
        className="border-t border-neutral-200 flex items-center justify-end gap-2 px-4 py-2 text-sm text-red-700 hover:bg-red-50"
      >
        <Trash size={16} /> Delete
      </button>
      {confirm &&
        createPortal(
          <div className="fixed inset-0 z-100 bg-black/50 flex items-center justify-center">
            <GalleryImageDeleteModal
              title="Delete folder?"
              description={`Delete ${folder_name} and all its images? This cannot be undone.`}
              deleteImage={remove}
              cancel={() => setConfirm(false)}
            />
          </div>,
          document.getElementById("modal--gallery"),
        )}
    </div>
  );
};
export default GalleryFolder;
