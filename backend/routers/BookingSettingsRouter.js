import { objectId, bodyObject } from "../utils/requestValidation.js";
import express from "express";
import { authenticate } from "../middlewares/authentication.js";
import { getBookingSettings, updateBookingSettings } from "../controllers/BookingSettingsController.js";

const router = express.Router();
router.get("/booking-settings", authenticate, getBookingSettings);
router.patch("/booking-settings", authenticate, bodyObject, updateBookingSettings);
export default router;
