import { objectId, bodyObject } from "../utils/requestValidation.js";
import express from "express";
import {
  blockDate,
  exportReport,
  getDateBookings,
  getDates,
} from "../controllers/EventDateController.js";
import { authenticate } from "../middlewares/authentication.js";
const router = express.Router();

router.get("/event-dates", authenticate, getDates);
router.get("/events-dates/export", authenticate, exportReport);
router.get("/events-dates/:date", authenticate, getDateBookings);
router.post("/event-dates/block", authenticate, bodyObject, blockDate);

export default router;
