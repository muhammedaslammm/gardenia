import AppError from "../utils/AppError.js";
import { text } from "../utils/requestValidation.js";
import { PassThrough } from "stream";
import mongoose from "mongoose";
import Gallery from "../models/gallery.model.js";
import cloudinary from "../config/cloudinary.js";

const uploadToCloudinary = (file, folder_name) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: `gardenia/${folder_name}`,
        transformation: [
          { width: 1400, height: 1400, crop: "limit" },
          { quality: "auto:good", fetch_format: "auto" },
        ],
      },
      (error, result) => {
        if (error) {
          reject(error);
          return;
        }

        resolve({
          public_id: result.public_id,
          url: result.secure_url,
        });
      },
    );

    const bufferStream = new PassThrough();
    stream.on("error", reject);
    bufferStream.on("error", reject);
    bufferStream.end(file.buffer);
    bufferStream.pipe(stream);
  });
};

export const createFolder = async (req, res) => {
  let { folder_name } = req.body;
  text(folder_name, "folder name");
  folder_name = folder_name.trim();
  if (folder_name.length < 2 || /[\/\\]/.test(folder_name))
    throw new AppError(
      "Use a folder name of at least two characters without slashes.",
      400,
    );
  if (!folder_name?.trim())
    return res
      .status(400)
      .json({ message: "Folder creation failed. Missing group name" });

  let group = await Gallery.findOne({ folder_name }).select("_id");
  if (group)
    return res
      .status(409)
      .json({ message: "Folder creation failed due to duplicate name" });

  await Gallery.create({ folder_name });
  return res.status(201).json({ message: "Folder successfully created" });
};

export const addImages = async (req, res) => {
  const folderId = req.params.id;
  const uploadedFiles = req.files || [];

  if (!folderId) {
    return res
      .status(400)
      .json({ message: "Image upload failed. Missing folder id" });
  }

  if (!uploadedFiles.length) {
    return res
      .status(400)
      .json({ message: "Image upload failed. No files provided" });
  }

  const folder = await Gallery.findById(folderId).select("_id folder_name");
  if (!folder) {
    return res.status(404).json({ message: "Folder not found" });
  }

  const results = await Promise.allSettled(
    uploadedFiles.map((file) => uploadToCloudinary(file, folder.folder_name)),
  );
  const uploadedImages = results
    .filter((result) => result.status === "fulfilled")
    .map((result) => result.value);
  const cleanup = async () => {
    const outcomes = await Promise.allSettled(
      uploadedImages.map((image) =>
        cloudinary.uploader.destroy(image.public_id),
      ),
    );
    outcomes.forEach((outcome, index) => {
      if (
        outcome.status === "rejected" ||
        !["ok", "not_found"].includes(outcome.value?.result)
      ) {
        console.error(
          "Gallery cleanup failed:",
          uploadedImages[index].public_id,
        );
      }
    });
  };
  if (results.some((result) => result.status === "rejected")) {
    await cleanup();
    throw new Error("Gallery upload batch failed");
  }

  // If the database write throws, its outcome may be unknown. Do not destroy
  // images that could already be referenced by a committed database update.
  let updated;
  try {
    updated = await Gallery.findByIdAndUpdate(folderId, {
      $push: { images: { $each: uploadedImages } },
    });
  } catch (error) {
    console.error(
      "Gallery database update outcome uncertain:",
      folderId,
      uploadedImages.map((image) => image.public_id),
    );
    throw error;
  }
  if (!updated) {
    await cleanup();
    throw new AppError("Folder no longer exists.", 404);
  }

  return res.status(201).json({ message: "Images uploaded successfully" });
};

export const deleteImages = async (req, res) => {
  const { folderId, imageId } = req.params;

  if (!folderId || !imageId) {
    return res.status(400).json({
      message: "Image deletion failed. Missing folder or image id",
    });
  }

  const folder = await Gallery.findById(folderId).select("_id images");
  if (!folder) {
    return res.status(404).json({ message: "Folder not found" });
  }

  const imageToDelete = folder.images?.find(
    (image) => image._id.toString() === imageId,
  );

  if (!imageToDelete) {
    return res.status(404).json({ message: "Image not found" });
  }

  if (imageToDelete.public_id) {
    const cloudinaryResult = await cloudinary.uploader.destroy(
      imageToDelete.public_id,
    );

    if (
      cloudinaryResult.result !== "ok" &&
      cloudinaryResult.result !== "not_found"
    ) {
      throw new Error("Cloudinary image deletion failed");
    }
  }

  const imageObjectId = mongoose.Types.ObjectId.isValid(imageId)
    ? new mongoose.Types.ObjectId(imageId)
    : imageId;

  await Gallery.findByIdAndUpdate(folderId, {
    $pull: { images: { _id: imageObjectId } },
  });

  return res.status(200).json({ message: "Image deleted successfully" });
};

export const getFolders = async (req, res) => {
  let folders = await Gallery.aggregate([
    { $project: { folder_name: 1, count: { $size: "$images" } } },
  ]);
  return res.json({ folders });
};

export const getFolderDetails = async (req, res) => {
  let folder = await Gallery.findOne({ _id: req.params.id }).select(
    "-updatedAt -__v -images.url",
  );
  if (!folder) return res.status(404).json({ message: "Folder not found" });
  return res.status(200).json(folder);
};

export const deleteFolder = async (req, res) => {
  let id = req.params.id;

  if (!id) {
    return res
      .status(400)
      .json({ message: "Folder deletion failed. Missing folder id" });
  }

  let folder = await Gallery.findById(id).select("_id folder_name images");
  if (!folder) {
    return res.status(404).json({ message: "Folder not found" });
  }

  const images = folder.images || [];
  const results = await Promise.allSettled(
    images.map(async (image) => {
      if (!image.public_id) return;
      const result = await cloudinary.uploader.destroy(image.public_id);
      if (!["ok", "not_found"].includes(result.result))
        throw new Error("Cloudinary deletion failed");
    }),
  );
  const removed = images
    .filter((_, index) => results[index].status === "fulfilled")
    .map((image) => image._id);
  if (removed.length)
    await Gallery.updateOne(
      { _id: id },
      { $pull: { images: { _id: { $in: removed } } } },
    );
  if (results.some((result) => result.status === "rejected")) {
    return res
      .status(409)
      .json({
        message:
          "Some images could not be deleted. Successfully deleted images were removed from the list. Retry to delete the remaining images.",
      });
  }
  // Do not delete a folder if another request added images in the meantime.
  const deleted = await Gallery.findOneAndDelete({
    _id: id,
    images: { $size: 0 },
  });
  if (!deleted)
    return res
      .status(409)
      .json({
        message: "Folder changed during deletion. Refresh and retry if needed.",
      });
  // Avoid deleting a Cloudinary folder path that may be shared or recreated.
  return res.status(200).json({ message: "Folder successfully deleted" });
};
