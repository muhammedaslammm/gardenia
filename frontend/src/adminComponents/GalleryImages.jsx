import { apiRequest } from "../utils/api";
import dayjs from "dayjs";
import { CaretRight, Plus, ImageSquare } from "phosphor-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useParams } from "react-router-dom";
import GalleryModal from "./modals/GalleryModal";
import GalleryIMG from "./GalleryIMG";

const GalleryImages = () => {
  const { id } = useParams();

  const [error, setError] = useState("");
  const [data, setData] = useState(null);
  const [modal, setModal] = useState(false);

  useEffect(() => {
    fetchFolder();
  }, [id]);

  const fetchFolder = async () => {
    setError("");
    try {
      const data = await apiRequest(`/api/gallery-folders/${id}`, {
        method: "GET",
        credentials: "include",
      });

      setData(data);
    } catch (error) {
      setError(error.message);
    }
  };

  return (
    <main className="flex flex-col gap-5 font--inter-tight">
      <div className="breadcrumbs flex items-center gap-1 text-[.9rem]">
        <Link to="/admin/gallery" className="text-green-900 hover:underline">
          Gallery Folders
        </Link>
        <CaretRight className="" />
        <span className="text-neutral-600 break-words">
          {data?.folder_name || "Images"}
        </span>
      </div>
      {error && (
        <div role="alert" className="border p-4">
          {error}{" "}
          <button className="underline" onClick={fetchFolder}>
            Retry
          </button>
        </div>
      )}
      {!error && data === null && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 animate-pulse">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="h-40 bg-neutral-200" />
          ))}
        </div>
      )}
      {!error && data !== null && (
        <>
          <div className="container flex flex-col gap-4">
            <div className="flex flex-wrap gap-4 items-center justify-between border-b border-neutral-200 pb-4">
              <div>
                <div className="text-[1.6rem] font--dm-serif-display break-words">{`${data.folder_name} Images`}</div>
                <div className="text-sm text-neutral-600">
                  {data.images.length}{" "}
                  {data.images.length === 1 ? "image" : "images"} · Created{" "}
                  {dayjs(data.createdAt).format("DD MMMM YYYY")}
                </div>
              </div>
              <button
                className="flex items-center gap-2 py-2.5 px-4 bg-green-900 text-white text-[.9rem] font-medium text-center hover:bg-green-800 transition-colors cursor-pointer"
                onClick={() => setModal(true)}
              >
                <Plus size={18} /> Add Images
              </button>
            </div>
            <div>
              {data.images.length === 0 ? (
                <div className="border border-dashed border-neutral-300 bg-neutral-50 flex flex-col items-center text-center gap-3 px-4 py-16">
                  <ImageSquare size={44} className="text-neutral-400" />
                  <div className="text-lg font-medium">No images yet</div>
                  <p className="text-sm text-neutral-600 max-w-sm">
                    Upload images to this folder to showcase them in the public
                    gallery.
                  </p>
                  <button
                    type="button"
                    onClick={() => setModal(true)}
                    className="flex items-center gap-2 bg-green-900 hover:bg-green-800 text-white px-4 py-2 font-medium cursor-pointer"
                  >
                    <Plus size={18} /> Add Images
                  </button>
                </div>
              ) : (
                <div className="columns-2 md:columns-3 xl:columns-4 gap-4">
                  {data.images.map((img) => (
                    <GalleryIMG
                      folderID={id}
                      img={img}
                      refetch={fetchFolder}
                      key={img._id}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
          {modal &&
            createPortal(
              <div className="fixed z-100 inset-0 bg-black/50 flex justify-center items-center">
                <GalleryModal
                  close={() => setModal(false)}
                  folderId={id}
                  refetch={fetchFolder}
                />
              </div>,
              document.getElementById("modal--gallery"),
            )}
        </>
      )}
    </main>
  );
};

export default GalleryImages;
