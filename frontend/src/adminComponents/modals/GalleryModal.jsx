import { apiRequest } from "../../utils/api";
import { X, ImageSquare, Plus, Spinner } from "phosphor-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

const GalleryModal = ({ close, folderId, refetch }) => {
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(false);
  const busy = useRef(false);
  const previews = useRef(new Set());
  const inputRef = useRef(null);

  const handleInputs = (event) => {
    if (busy.current) return;
    const files = Array.from(event.target.files || []);
    if (files.length === 0) return;

    event.target.value = "";
    if (images.length + files.length > 10) {
      toast.error("Select at most 10 images per upload.");
      return;
    }
    if (files.some((file) => file.size > 10 * 1024 * 1024)) {
      toast.error("Each image must be 10 MB or smaller.");
      return;
    }
    if (
      files.some(
        (file) =>
          !["image/jpeg", "image/jpg", "image/png", "image/webp"].includes(
            file.type,
          ),
      )
    ) {
      toast.error("Only JPEG, PNG and WebP images are allowed.");
      return;
    }
    const selected = files.map((file) => ({
      file,
      preview: URL.createObjectURL(file),
      id: crypto.randomUUID(),
    }));

    selected.forEach((image) => previews.current.add(image.preview));
    setImages((prev) => [...prev, ...selected]);
    event.target.value = null;
  };

  const removeFile = (id) => {
    if (busy.current) return;
    const image = images.find((item) => item.id === id);
    if (image) {
      URL.revokeObjectURL(image.preview);
      previews.current.delete(image.preview);
    }
    setImages((prev) => prev.filter((file) => file.id !== id));
  };

  const submitImages = async () => {
    if (busy.current) return;
    if (!folderId) {
      toast.error("Missing gallery folder information");
      return;
    }

    if (images.length === 0) {
      toast.error("Please select at least one image");
      return;
    }

    busy.current = true;
    setLoading(true);

    try {
      const formData = new FormData();
      images.forEach((image) => formData.append("file", image.file));

      const data = await apiRequest(`/api/gallery-folders/${folderId}/images`, {
        method: "PATCH",
        body: formData,
        credentials: "include",
      });

      toast.success(data.message || "Images uploaded successfully");
      refetch?.();
      close();
    } catch (error) {
      toast.error(error.message || "Failed to upload images");
    } finally {
      busy.current = false;
      setLoading(false);
    }
  };

  useEffect(() => {
    return () => {
      previews.current.forEach((url) => URL.revokeObjectURL(url));
      previews.current.clear();
    };
  }, []);

  return (
    <div className="w-[40rem] max-w-[95vw] max-h-[90vh] overflow-y-auto bg-white py-4 px-6 mb-[2rem] font--inter-tight">
      <div className="flex justify-between items-center gap-3">
        <h2 className="text-[1.6rem] font-medium font--dm-serif-display">
          Add New Images
        </h2>
        <button
          type="button"
          aria-label="Close"
          disabled={loading}
          onClick={() => {
            if (!busy.current) close();
          }}
        >
          <X className="w-[1.3rem] h-[1.3rem] text-red-700 cursor-pointer disabled:cursor-not-allowed" />
        </button>
      </div>
      <div className="space-y-6">
        <p>Select images to upload to this gallery folder.</p>
        <div className="space-y-2">
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            disabled={loading}
            className="hidden"
            ref={inputRef}
            onChange={handleInputs}
          />
          <button
            type="button"
            disabled={loading || images.length >= 10}
            onClick={() => inputRef.current.click()}
            className="w-full border border-dashed border-green-900/40 bg-green-50 hover:bg-green-100 flex flex-col items-center gap-2 py-6 px-3 text-green-900 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Plus size={28} />
            <span className="font-semibold">Select Images</span>
            <span className="text-xs text-neutral-600">
              JPEG, PNG or WebP · Up to 10 MB each
            </span>
          </button>
        </div>
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <span className="font-medium">Selected Images</span>
            <span className="text-sm text-neutral-600">
              {images.length} / 10
            </span>
          </div>
          {images.length === 0 ? (
            <div className="border border-neutral-200 bg-neutral-50 flex flex-col items-center gap-2 py-8 text-sm text-neutral-600">
              <ImageSquare size={32} className="text-neutral-400" />
              No images selected
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {images.map((image) => (
                <div
                  key={image.id}
                  className="relative border border-neutral-200 min-w-0"
                >
                  <img
                    src={image.preview}
                    alt={image.file.name}
                    className="w-full aspect-[4/3] object-cover"
                  />
                  <div className="p-2 text-xs space-y-1">
                    <div className="truncate" title={image.file.name}>
                      {image.file.name}
                    </div>
                    <div className="text-neutral-600">
                      {(image.file.size / (1024 * 1024)).toFixed(2)} MB
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={loading}
                    aria-label="Remove selected image"
                    onClick={() => removeFile(image.id)}
                    className="absolute top-1 right-1 bg-white text-red-700 hover:bg-red-50 p-1 cursor-pointer disabled:opacity-50"
                  >
                    <X size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="flex gap-3 mt-2">
          <button
            type="button"
            disabled={loading}
            className="border border-neutral-400 px-4 py-2 cursor-pointer disabled:opacity-80 disabled:cursor-not-allowed"
            onClick={() => {
              if (!busy.current) close();
            }}
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={loading || !images.length}
            className="flex-1 bg-green-900 text-white font-semibold py-2 hover:bg-green-800 transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-80"
            onClick={submitImages}
          >
            {loading ? (
              <span className="flex justify-center items-center gap-2">
                Uploading{" "}
                <Spinner className="animate-spin w-[1.5rem] h-[1.5rem]" />
              </span>
            ) : (
              "Upload Images"
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
export default GalleryModal;
