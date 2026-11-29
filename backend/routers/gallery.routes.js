import AppError from "../utils/AppError.js";
import { uploadLimit } from "../middlewares/rateLimit.js";
import { authenticate } from "../middlewares/authentication.js";
import { objectId, bodyObject } from "../utils/requestValidation.js";
import express from "express";
import multer from "multer";
import {
  addImages,
  createFolder,
  deleteFolder,
  deleteImages,
  getFolderDetails,
  getFolders,
} from "../controllers/gallery.controller.js";

const router = express.Router();
router.param("folderId", (_req, _res, next, value) => {
  objectId(value, "folderId");
  next();
});
router.param("id", (_req, _res, next, value) => {
  objectId(value, "id");
  next();
});
router.param("imageId", (_req, _res, next, value) => {
  objectId(value, "imageId");
  next();
});
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 10, fields: 0, parts: 11 },
  fileFilter: (_req, file, cb) => {
    const allowedMimeTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/jpg",
    ];
    if (allowedMimeTypes.includes(file.mimetype)) {
      cb(null, true);
      return;
    }
    cb(new AppError("Only JPEG, PNG and WebP images are allowed.", 400));
  },
});

router.post("/gallery-folders", authenticate, bodyObject, createFolder);
router.patch(
  "/gallery-folders/:id/images",
  authenticate,
  uploadLimit,
  upload.array("file", 10),
  addImages,
);
router.get("/gallery-folders", getFolders);
router.get("/gallery-folders/:id", getFolderDetails);
router.delete("/gallery-folders/:id", authenticate, deleteFolder);
router.delete(
  "/gallery-folders/:folderId/images/:imageId",
  authenticate,
  deleteImages,
);

export default router;
