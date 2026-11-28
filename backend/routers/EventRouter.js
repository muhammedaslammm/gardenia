import { rescheduleEvent } from "../controllers/RescheduleController.js";
import { objectId, bodyObject } from "../utils/requestValidation.js";
import express from "express";
import {
  addPayment,
  finalizeAmount,
  cancelEvent,
  createCharges,
  createEvent,
  deleteEvent,
  getCancelledEvents,
  getCharges,
  getEvent,
  getEventCancelData,
  getEvents,
  getEventsExcel,
  getPaymentsExcel,
  getSearch,
  getSourceDetail,
  updateEvent,
} from "../controllers/EventController.js";
import { authenticate } from "../middlewares/authentication.js";
const router = express.Router();
router.param("id", (_req, _res, next, value) => { objectId(value, "id"); next(); });
router.param("reScheduledEventId", (_req, _res, next, value) => { objectId(value, "reScheduledEventId"); next(); });

router.post("/events/report/excel-events", authenticate, getEventsExcel);
router.post("/events/report/excel-payments", authenticate, getPaymentsExcel);

router.get("/events", authenticate, getEvents);
router.get("/events/search", authenticate, getSearch);
router.get("/events/cancel", authenticate, getCancelledEvents);
router.get("/events/:id", authenticate, getEvent);
router.post("/events", authenticate, bodyObject, createEvent);
router.patch("/events/:id/reschedule", authenticate, bodyObject, rescheduleEvent);
router.patch("/events/:id", authenticate, bodyObject, updateEvent);
router.delete("/events/:id", authenticate, deleteEvent);

router.post("/events/:id/finalize-amount", authenticate, bodyObject, finalizeAmount);
router.post("/events/:id/payments", authenticate, bodyObject, addPayment);

router.post("/events/:id/add-ons", authenticate, bodyObject, createCharges);
router.get("/events/:id/add-ons", authenticate, getCharges);

router.patch("/events/:id/cancel", authenticate, bodyObject, cancelEvent);
router.get("/events/:id/cancel", authenticate, getEventCancelData);
router.get(
  "/events/:reScheduledEventId/source-detail",
  authenticate,
  getSourceDetail,
);

export default router;
