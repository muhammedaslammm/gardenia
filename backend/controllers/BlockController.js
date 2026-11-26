import { bookingTransaction, lockBookingDate } from "../utils/bookingTransaction.js";
import Block from "../models/BlockModal.js";
import EventDate from "../models/DateModel.js";
import User from "../models/UserModel.js";
import getBlockData from "../utils/getBlockData.js";
import {
  checkBlockAvailability,
  refreshDateEventStats,
} from "../services/availabilityService.js";

export const createBlock = async (req, res) => {
  try {
    return await bookingTransaction(res, async (res, afterCommit) => {
      const { date, stage } = req.body;
      const { start_time, end_time, ...rest } = getBlockData(req.body);
      await lockBookingDate(date);
      const availability = await checkBlockAvailability({
        date,
        stage,
        start_time,
        end_time,
      });
      if (!availability.available) {
        return res.status(409).json({ message: availability.message });
      }

      const author = (await User.findById(req.userId).select("username"))
        ?.username;
      const block = await Block.create({
        ...rest,
        date,
        stage,
        start_time,
        end_time,
        status: "active",
        author: { name: author },
        author_timeline: [{ name: author }],
      });

      await EventDate.updateOne(
        {
          date: {
            $gte: new Date(`${date}T00:00:00.000Z`),
            $lte: new Date(`${date}T23:59:59.999Z`),
          },
        },
        {
          $push: { blocks: block._id },
          $setOnInsert: { date: new Date(`${date}T00:00:00.000Z`) },
        },
        { upsert: true },
      );

      await refreshDateEventStats(date);
      return res.status(201).json({ message: "Time Slot Blocked", block });
    });
  } catch (error) {
    console.error("block creation failed:", error.message);
    return res.status(error.statusCode || 500).json({ message: error.message });
  }
};

export const deleteBlock = async (req, res) => {
  try {
    return await bookingTransaction(res, async (res, afterCommit) => {
      const { id } = req.params;
      const block = await Block.findById(id).select("date");
      if (!block) return res.status(404).json({ message: "Block Not Found" });

      await lockBookingDate(block.date);
      await Block.deleteOne({ _id: id });
      await EventDate.updateOne(
        {
          date: {
            $gte: new Date(`${block.date}T00:00:00.000Z`),
            $lte: new Date(`${block.date}T23:59:59.999Z`),
          },
        },
        { $pull: { blocks: id } },
      );
      await refreshDateEventStats(block.date);
      return res.json({ message: "Block Deleted" });
    });
  } catch (error) {
    console.error("failed to delete the block:", error.message);
    return res.status(error.statusCode || 500).json({ message: error.message });
  }
};
