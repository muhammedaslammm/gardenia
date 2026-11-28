import { dateOnly, monthYear } from "../utils/requestValidation.js";
import EventDate from "../models/DateModel.js";
import Gallery from "../models/gallery.model.js";

export const getMonthEvents = async (req, res) => {
  let { month, year } = req.query;
  monthYear(req.query);

  let month_start = new Date(year, parseInt(month) - 1, 1);
  let month_end = new Date(year, parseInt(month), 1);

  let dates = await EventDate.aggregate([
    {
      $match: {
        date: { $gte: month_start, $lt: month_end },
      },
    },
    {
      $lookup: {
        from: "events",
        localField: "events",
        foreignField: "_id",
        as: "events",
      },
    },
    {
      $lookup: {
        from: "blocks",
        localField: "blocks",
        foreignField: "_id",
        as: "blocks",
      },
    },
    {
      $addFields: {
        events: {
          $filter: {
            input: "$events",
            as: "event",
            cond: {
              $ne: ["$$event.cancelled", true],
            },
          },
        },
        blocks: {
          $filter: {
            input: "$blocks",
            as: "block",
            cond: {
              $ne: ["$$block.status", "freeze"],
            },
          },
        },
      },
    },
    {
      $project: {
        date: 1,
        events: { $size: "$events" },
        blocks: { $size: "$blocks" },
      },
    },
  ]);

  return res.json({ dates });
};

export const getDateDetails = async (req, res) => {
  let { date } = req.params;
  dateOnly(date);
  let data = await EventDate.aggregate([
    {
      $match: {
        date: {
          $gte: new Date(`${date}T00:00:00.000Z`),
          $lte: new Date(`${date}T23:59:59.999Z`),
        },
      },
    },
    {
      $lookup: {
        from: "events",
        localField: "events",
        foreignField: "_id",
        as: "events",
      },
    },
    {
      $lookup: {
        from: "blocks",
        localField: "blocks",
        foreignField: "_id",
        as: "blocks",
      },
    },
    {
      $addFields: {
        events: {
          $filter: {
            input: "$events",
            as: "event",
            cond: {
              $ne: ["$$event.cancelled", true],
            },
          },
        },
        blocks: {
          $filter: {
            input: "$blocks",
            as: "block",
            cond: {
              $ne: ["$$block.status", "freeze"],
            },
          },
        },
      },
    },
    {
      $project: {
        date: 1,
        mainhall_stat: 1,
        minihall_stat: 1,
        mainhall_block_stat: 1,
        minihall_block_stat: 1,
        "events.start_time": 1,
        "events.end_time": 1,
        "blocks.start_time": 1,
        "blocks.end_time": 1,
      },
    },
  ]);
  return res.json({ data: data[0] });
};

export const getGallery = async (req, res) => {
  const galleries = await Gallery.find({
    images: { $exists: true, $ne: [] },
  }).select("_id folder_name images");
  return res.status(200).json({ folders: galleries });
};
