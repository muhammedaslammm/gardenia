import { objectId, bodyObject } from "../utils/requestValidation.js";
import express from "express";
import { createBlock, deleteBlock } from "../controllers/BlockController.js";
import { authenticate } from "../middlewares/authentication.js";

const router = express.Router();
router.param("id", (_req, _res, next, value) => { objectId(value, "id"); next(); });

router.post("/admin/block", authenticate, bodyObject, createBlock);
router.delete("/admin/block/:id", authenticate, deleteBlock);

export default router;
