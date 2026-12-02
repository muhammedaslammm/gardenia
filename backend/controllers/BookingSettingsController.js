import BookingSettings from "../models/BookingSettingsModel.js";

const DEFAULTS = {
  hallBuffers: {
    main_hall: { beforeMinutes: 120, afterMinutes: 120 },
    mini_hall: { beforeMinutes: 120, afterMinutes: 120 },
  },
};

export const getBookingSettings = async (_req, res) => {
  let settings = await BookingSettings.findOne();
  if (!settings) settings = await BookingSettings.create(DEFAULTS);
  return res.json(settings);
};

export const updateBookingSettings = async (req, res) => {
  if (req.userRole !== "owner") {
    return res
      .status(403)
      .json({ message: "You are not authorized to update booking settings." });
  }

  const { hallBuffers } = req.body;
  if (
    !hallBuffers ||
    typeof hallBuffers !== "object" ||
    Array.isArray(hallBuffers)
  ) {
    return res.status(400).json({ message: "hallBuffers is required" });
  }

  const halls = Object.keys(hallBuffers);
  if (
    !halls.length ||
    halls.some((hall) => !["main_hall", "mini_hall"].includes(hall))
  ) {
    return res
      .status(400)
      .json({ message: "Provide settings for Main Hall or Mini Hall." });
  }
  const normalized = {};
  for (const hall of halls) {
    const value = hallBuffers[hall];
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      return res
        .status(400)
        .json({ message: `Settings for ${hall} are required` });
    }
    for (const [hoursField, minutesField] of [
      ["beforeHours", "beforeMinutes"],
      ["afterHours", "afterMinutes"],
    ]) {
      const hours = Number(value[hoursField]);
      const minutes = hours * 60;
      if (
        !["number", "string"].includes(typeof value[hoursField]) ||
        String(value[hoursField]).trim() === "" ||
        !Number.isFinite(hours) ||
        hours < 0 ||
        minutes > 1440 ||
        !Number.isInteger(minutes / 15)
      ) {
        return res.status(400).json({
          message: `${hall}.${hoursField} must be a non-negative hour value in 15-minute increments, up to 24 hours`,
        });
      }
      normalized[`hallBuffers.${hall}.${minutesField}`] = minutes;
    }
  }

  const settings = await BookingSettings.findOneAndUpdate(
    {},
    { $set: normalized },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
  );
  return res.json(settings);
};
