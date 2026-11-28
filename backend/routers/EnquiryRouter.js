import { enquiryLimit } from "../middlewares/rateLimit.js";
import { objectId, bodyObject } from "../utils/requestValidation.js";
import express from "express";
import {
  createEnquiry,
  getEnquiries,
  updateEnquiry,
} from "../controllers/EnquiryController.js";
import { authenticate } from "../middlewares/authentication.js";

const router = express.Router();
router.param("id", (_req, _res, next, value) => { objectId(value, "id"); next(); });

router.post("/enquiries", enquiryLimit, bodyObject, createEnquiry);
router.get("/enquiries", authenticate, getEnquiries);
router.patch("/enquiries/:id", authenticate, bodyObject, updateEnquiry);

export default router;
