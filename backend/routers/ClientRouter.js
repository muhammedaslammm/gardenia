import express from "express";
import {
  getDateDetails,
  getGallery,
  getMonthEvents,
} from "../controllers/ClientEventsController.js";

import { getPublicAvailability } from "../controllers/PublicAvailabilityController.js";
import { createRateLimit } from "../middlewares/rateLimit.js";

const router = express.Router();
const availabilityLimit = createRateLimit({
  windowMs: 15 * 60000,
  max: 15,
  message: "Too many availability checks. Please try again later.",
});
router.get("/public/availability", availabilityLimit, getPublicAvailability);

router.get("/client/events", getMonthEvents);
router.get("/client/events/:date", getDateDetails);
router.get("/client/gallery", getGallery);

export default router;
