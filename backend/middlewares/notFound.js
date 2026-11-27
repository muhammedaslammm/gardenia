import AppError from "../utils/AppError.js";

const notFound = (req, res, next) => {
  next(new AppError("Requested endpoint not found.", 404));
};

export default notFound;
