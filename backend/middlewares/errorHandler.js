import multer from "multer";
import AppError from "../utils/AppError.js";

const errorHandler = (error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  // Expected application errors
  if (
    error instanceof AppError &&
    error.statusCode >= 400 &&
    error.statusCode < 500
  ) {
    return res.status(error.statusCode).json({
      message: error.message,
    });
  }

  // Invalid JSON request body
  if (error.type === "entity.parse.failed") {
    return res.status(400).json({
      message: "Invalid JSON request body.",
    });
  }

  // Request body exceeds allowed size
  if (error.type === "entity.too.large") {
    return res.status(413).json({
      message: "Request body is too large.",
    });
  }

  if (error instanceof multer.MulterError) {
    const messages = {
      LIMIT_FILE_SIZE: "Each image must be 10 MB or smaller.",
      LIMIT_FILE_COUNT: "Upload at most 10 images at a time.",
      LIMIT_UNEXPECTED_FILE: "Unexpected upload field or too many images.",
      LIMIT_PART_COUNT: "Too many upload parts.",
      LIMIT_FIELD_COUNT: "Unexpected upload fields.",
    };
    return res.status(error.code === "LIMIT_FILE_SIZE" ? 413 : 400).json({
      message: messages[error.code] || "Invalid image upload request.",
    });
  }

  // Unexpected errors
  console.error({
    timestamp: new Date().toISOString(),
    method: req.method,
    path: req.path,
    errorName: error.name,
    message: error.message,
  });

  return res.status(500).json({
    message: "Something went wrong. Please try again later.",
  });
};

export default errorHandler;
