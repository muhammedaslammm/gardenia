import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";
import userRouter from "./routers/UserRouter.js";
import jobRouter from "./routers/JobRouter.js";
import eventRouter from "./routers/EventRouter.js";
import eventDateRouter from "./routers/DateRouter.js";
import blockRouter from "./routers/BlockRouter.js";
import enquiryRouter from "./routers/EnquiryRouter.js";
import galleryRouter from "./routers/gallery.routes.js";

import clientRouter from "./routers/ClientRouter.js";
import bookingSettingsRouter from "./routers/BookingSettingsRouter.js";

import AppError from "./utils/AppError.js";
import errorHandler from "./middlewares/errorHandler.js";
import notFound from "./middlewares/notFound.js";

import { apiLimit } from "./middlewares/rateLimit.js";

dotenv.config();
const app = express();
// Enable only after confirming the ingress has exactly one trusted proxy hop.
if (process.env.TRUST_PROXY_ONE_HOP === "true") app.set("trust proxy", 1);
const allowedOrigins = [
  "http://localhost:5173",
  "https://www.gardeniaconventioncenter.in",
  "https://gardeniaconventioncenter.in",
];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new AppError("Origin not allowed.", 403));
      }
    },
    credentials: true,
  }),
);

app.use("/api", apiLimit);
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());

app.use("/api", clientRouter);
app.use("/api", userRouter);
app.use("/api/jobs", jobRouter);
app.use("/api", eventRouter);
app.use("/api", bookingSettingsRouter);
app.use("/api", eventDateRouter);
app.use("/api", blockRouter);
app.use("/api", enquiryRouter);
app.use("/api", galleryRouter);

// Unknown endpoints
app.use(notFound);

// Centralized error handling
app.use(errorHandler);

export default app;
