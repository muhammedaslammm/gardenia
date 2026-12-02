import { objectId, bodyObject } from "../utils/requestValidation.js";
import express from "express";
import {
  createJob,
  deleteJob,
  getJobs,
  updateJob,
} from "../controllers/JobController.js";
import { authenticate } from "../middlewares/authentication.js";
const router = express.Router();
router.param("id", (_req, _res, next, value) => {
  objectId(value, "id");
  next();
});

router.post("/", authenticate, bodyObject, createJob);
router.get("/", getJobs);
router.put("/:id", authenticate, bodyObject, updateJob);
router.delete("/:id", authenticate, deleteJob);

export default router;
