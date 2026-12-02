import { Spinner, Warning, X } from "phosphor-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

const GalleryImageDeleteModal = ({ cancel, deleteImage, title = "Delete this image?", description = "Are you sure you want to delete this image?" }) => {
  const busy = useRef(false);
  const [loading, setLoading] = useState(false);
  const triggerDelete = async () => {
    if (busy.current) return;
    busy.current = true;
    setLoading(true);
    try {
      let response = await deleteImage();
      toast.success(response.message);
      cancel();
    } catch (error) {
      console.log(error.message);
      toast.error(error.message);
    } finally {
      busy.current = false;
      setLoading(false);
    }
  };
  return (
    <div className="w-[40rem] max-w-[95vw] max-h-[90vh] overflow-y-auto bg-white py-4 px-6 mb-[2rem] font--inter-tight">
      <div className="flex justify-between items-center gap-3">
        <h2 className="text-[1.6rem] font-medium font--dm-serif-display">{title}</h2>
        <button type="button" aria-label="Close" disabled={loading} onClick={() => { if (!busy.current) cancel(); }}><X className="w-[1.3rem] h-[1.3rem] text-red-700 cursor-pointer" /></button>
      </div>
      <div className="space-y-6">
        <p className="break-words">{description}</p>
        <div className="flex items-start gap-3 border border-red-200 bg-red-50 p-3 text-sm text-red-900">
          <Warning size={20} className="shrink-0" aria-hidden="true" />
          <div><div className="font-semibold">This action cannot be undone.</div><p>Deleted images will no longer be available in the gallery.</p></div>
        </div>
        <div className="flex gap-3 mt-2">
          <button type="button" className="border border-neutral-400 px-4 py-2 cursor-pointer disabled:opacity-80 disabled:cursor-not-allowed" disabled={loading} onClick={() => { if (!busy.current) cancel(); }}>Cancel</button>
          <button type="button" className="flex-1 bg-red-800 text-white font-semibold py-2 hover:bg-red-900 transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-80" disabled={loading} onClick={triggerDelete}>{loading ? <span className="flex justify-center items-center gap-2">Deleting <Spinner className="animate-spin w-[1.5rem] h-[1.5rem]" /></span> : "Delete"}</button>
        </div>
      </div>
    </div>
  );
};
export default GalleryImageDeleteModal;
