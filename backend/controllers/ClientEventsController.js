import Gallery from "../models/gallery.model.js";

export const getGallery = async (req, res) => {
  const galleries = await Gallery.find({
    images: { $exists: true, $ne: [] },
  }).select("_id folder_name images");
  return res.status(200).json({ folders: galleries });
};
