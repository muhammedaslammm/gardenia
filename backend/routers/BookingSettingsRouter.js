import { bodyObject } from "../utils/requestValidation.js";
import express from "express";
import { authenticate } from "../middlewares/authentication.js";
import {
  getBookingSettings,
  updateBookingSettings,
} from "../controllers/BookingSettingsController.js";

import { ownerOnly } from "../controllers/AccountController.js";

const router = express.Router();
router.get("/booking-settings", authenticate, ownerOnly, getBookingSettings);
router.patch(
  "/booking-settings",
  authenticate,
  ownerOnly,
  bodyObject,
  updateBookingSettings,
);
export default router;
