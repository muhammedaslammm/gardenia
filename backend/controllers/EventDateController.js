import { dateOnly, monthYear } from "../utils/requestValidation.js";
import { getDateStats } from "../services/availabilityService.js";
import { createBlock } from "./BlockController.js";
import EventDate from "../models/DateModel.js";

export const getDates = async (req, res) => {
  let { month, year, date } = req.query;

  if (date !== undefined) {
    dateOnly(date);
    let date_result = await EventDate.aggregate([
      {
        $match: {
          date: {
            $gte: new Date(`${date}T00:00:00.000Z`),
            $lte: new Date(`${date}T23:59:59.000Z`),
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
        $project: {
          date: 1,
          mainhall_stat: 1,
          minihall_stat: 1,
          block_stat: 1,
          blocks: 1,
          "events.date": 1,
          "events.stage": 1,
          "events.start_time": 1,
          "events.end_time": 1,
          "events.cancelled": 1,
        },
      },
    ]);
    date_result = date_result.length
      ? date_result[0]
      : {
          date: new Date(date),
          events: [],
          mainhall_stat: 1,
          minihall_stat: 1,
          block_stat: 1,
        };
    if (date_result.blocks) {
      Object.assign(
        date_result,
        getDateStats(
          date_result.events.filter((event) => !event.cancelled),
          date_result.blocks,
        ),
      );
      delete date_result.blocks;
      for (const event of date_result.events) {
        delete event.date;
        delete event.stage;
      }
    }
    res.json({ date_result });
  } else {
    monthYear(req.query);
    month = parseInt(month);
    year = parseInt(year);

    let month_start = new Date(Date.UTC(year, month - 1, 1));
    let month_end = new Date(Date.UTC(year, month, 1));

    let query = [{ $match: { date: { $gte: month_start, $lt: month_end } } }];
    let filter_query = [];

    if (req.query.destination) {
      filter_query.push({
        $project: {
          date: 1,
          mainhall_stat: 1,
          minihall_stat: 1,
          "events.start_time": 1,
          "events.end_time": 1,
          "events.cancelled": 1,
        },
      });
    } else {
      filter_query = [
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
                cond: { $ne: ["$$event.cancelled", true] },
              },
            },
            blocks: {
              $filter: {
                input: "$blocks",
                as: "block",
                cond: { $ne: ["$$block.status", "freeze"] },
              },
            },
            cancelled: {
              $filter: {
                input: "$events",
                as: "event",
                cond: {
                  $eq: ["$$event.cancelled", true],
                },
              },
            },
          },
        },
        {
          $project: {
            date: 1,
            events: { $size: "$events" },
            cancelled: { $size: "$cancelled" },
            blocks: { $size: "$blocks" },
          },
        },
      ];
    }

    let dates = await EventDate.aggregate([...query, ...filter_query]);

    res.json({ dates });
  }
};

export const getDateBookings = async (req, res) => {
  let { date } = req.params;
  dateOnly(date);
  let data = (
    await EventDate.aggregate([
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
        $project: {
          date: 1,
          "events._id": 1,
          "events.booking_number": 1,
          "events.date": 1,
          "events.event_name": 1,
          "events.stage": 1,
          "events.event": 1,
          "events.start_time": 1,
          "events.end_time": 1,
          "events.name": 1,
          "events.cancelled": 1,
          blocks: 1,
          mainhall_stat: 1,
          minihall_stat: 1,
          mainhall_block_stat: 1,
          minihall_block_stat: 1,
        },
      },
    ])
  )[0];
  if (data)
    Object.assign(
      data,
      getDateStats(
        data.events.filter((event) => !event.cancelled),
        data.blocks,
      ),
    );
  return res.json({ data });
};

export const exportReport = async (req, res) => {
  let { start_date, end_date } = req.query;
  res.json({ message: "hey" });
};

// Legacy endpoint must not bypass the same availability and transaction rules.
export const blockDate = createBlock;
