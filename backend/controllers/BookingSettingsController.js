import BookingSettings from "../models/BookingSettingsModel.js";

const DEFAULTS = {
  hallBuffers: {
    main_hall: { beforeMinutes: 120, afterMinutes: 120 },
    mini_hall: { beforeMinutes: 120, afterMinutes: 120 },
  },
};

export const getBookingSettings = async (_req, res) => {
  try {
    let settings = await BookingSettings.findOne();
    if (!settings) settings = await BookingSettings.create(DEFAULTS);
    return res.json(settings);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const updateBookingSettings = async (req, res) => {
  if (!["owner", "supervisor"].includes(req.userRole)) {
    return res.status(403).json({ message: "You are not authorized to update booking settings." });
  }

  try {
    const { hallBuffers } = req.body;
    if (!hallBuffers || typeof hallBuffers !== "object") {
      return res.status(400).json({ message: "hallBuffers is required" });
    }

    const normalized = {};
    for (const hall of ["main_hall", "mini_hall"]) {
      const value = hallBuffers[hall];
      if (!value || typeof value !== "object") {
        return res.status(400).json({ message: `Settings for ${hall} are required` });
      }
      normalized[hall] = {};
      for (const [hoursField, minutesField] of [["beforeHours", "beforeMinutes"], ["afterHours", "afterMinutes"]]) {
        const hours = Number(value[hoursField]);
        const minutes = hours * 60;
        if (value[hoursField] === undefined || !Number.isFinite(hours) || hours < 0 || minutes > 1440 || !Number.isInteger(minutes)) {
          return res.status(400).json({ message: `${hall}.${hoursField} must be a non-negative hour value in 15-minute increments, up to 24 hours` });
        }
        normalized[hall][minutesField] = minutes;
      }
    }

    const settings = await BookingSettings.findOneAndUpdate(
      {},
      { $set: { hallBuffers: normalized } },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
    );
    return res.json(settings);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};
