import Block from "../models/BlockModal.js";
import EventDate from "../models/DateModel.js";
import User from "../models/UserModel.js";
import getBlockData from "../utils/getBlockData.js";
import getBlockStat from "../utils/getBlockStat.js";
import { getBufferDefaults, refreshDateEventStats } from "../services/availabilityService.js";

export const createBlock = async (req, res) => {
  try {
    let { date, stage } = req.body;
    console.log("start time:", req.body.start_time);
    let { start_time, end_time, ...rest } = getBlockData(req.body);
    const defaults = await getBufferDefaults();
    const appliedBuffer = defaults[stage] || { beforeMinutes: 120, afterMinutes: 120 };
    const before_buffer_minutes = appliedBuffer.beforeMinutes;
    const after_buffer_minutes = appliedBuffer.afterMinutes;
    let stat = await getBlockStat(date, stage, start_time, end_time);
    if (stat?.message) return res.status(400).json({ message: stat?.message });
    let author = (await User.findOne({ _id: req.userId }))?.username;

    let session = await mongoose.startSession();

    // await session.withTransaction(async () => {
    //   console.log("start time:", start_time);
    //   const block = await Block.create(
    //     [
    //       {
    //         ...rest,
    //         date,
    //         stage,
    //         start_time,
    //         end_time,
    //         author: { name: author },
    //         author_timeline: [{ name: author }],
    //       },
    //     ],
    //     { session },
    //   );
    //   await EventDate.updateOne(
    //     {
    //       date: {
    //         $gte: new Date(`${date}T00:00:00.000Z`),
    //         $lte: new Date(`${date}T23:59:59.999Z`),
    //       },
    //     },
    //     {
    //       $set: stat,
    //       $push: { blocks: block._id },
    //       $setOnInsert: { date: new Date(date) },
    //     },
    //     {
    //       upsert: true,
    //       session,
    //     },
    //   );
    // });

    const block = await Block.create({
      ...rest,
      date,
      stage,
      start_time,
      end_time,
      before_buffer_minutes,
      after_buffer_minutes,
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
        $set: stat,
        $push: { blocks: block._id },
        $setOnInsert: { date: new Date(date) },
      },
      {
        upsert: true,
      },
    );

    return res.json({ message: "Time Slot Booked" });
  } catch (error) {
    console.log("block creation failed:", error.message);
    return res.status(500).json({ message: error.message });
  }
};

export const deleteBlock = async (req, res) => {
  try {
    const { id } = req.params;
    const block = await Block.findById(id).select("date");
    if (!block) return res.status(404).json({ message: "Block Not Found" });

    await Block.deleteOne({ _id: id });
    await EventDate.updateOne(
      { date: { $gte: new Date(`${block.date}T00:00:00.000Z`), $lte: new Date(`${block.date}T23:59:59.999Z`) } },
      { $pull: { blocks: id } },
    );
    await refreshDateEventStats(block.date);
    return res.json({ message: "Block Deleted" });
  } catch (error) {
    console.log("failed to delete the block:", error.message);
    return res.status(500).json({ message: error.message });
  }
};
