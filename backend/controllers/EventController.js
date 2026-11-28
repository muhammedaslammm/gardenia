import {
  validateBooking,
  bookingFields,
  sameBookingDay,
  objectId,
  pick,
  invalid,
  text,
  literalRegex,
  dateRange,
} from "../utils/requestValidation.js";
import AppError from "../utils/AppError.js";
import {
  toPaise,
  paymentModes,
  validateInitialPayment,
  initialPayment,
  getPaymentRecorder,
} from "../utils/money.js";
import {
  bookingTransaction,
  lockBookingDate,
} from "../utils/bookingTransaction.js";
import EventDate from "../models/DateModel.js";
import Event from "../models/EventModel.js";
import User from "../models/UserModel.js";
import getData from "../utils/getData.js";
import mongoose from "mongoose";
import CancelEventModel from "../models/CancelEventModel.js";
import ExcelJS from "exceljs";
import dayjs from "dayjs";
import Block from "../models/BlockModal.js";
import {
  checkEventAvailability,
  removeBlocksOverlappingEvent,
  refreshDateBlocks,
  refreshDateEventStats,
} from "../services/availabilityService.js";
import {
  sendEventCancellationNotification,
  sendEventCreationNotification,
} from "../utils/resendEmailService.js";

export const createEvent = async (req, res) => {
  validateBooking(req.body);
  sameBookingDay(req.body.date, req.body.start_time, req.body.end_time);
  if (req.body.selected) objectId(req.body.selected, "selected event");
  return await bookingTransaction(res, async (res, afterCommit) => {
    const client_data = { ...req.body, ...validateInitialPayment(req.body) };
    let staff = await User.findOne({ _id: req.userId });

    let matching_booking_num = await Event.findOne({
      booking_number: client_data.booking_number,
    }).select("_id");

    if (matching_booking_num)
      return res.status(409).json({
        message: "Event Creation Failed : Booking number already taken",
      });

    let new_event = getData(client_data, staff);

    await lockBookingDate(new_event.date);
    const availability = await checkEventAvailability({
      date: new_event.date,
      stage: new_event.stage,
      start_time: new_event.start_time,
      end_time: new_event.end_time,
    });
    if (!availability.available) {
      return res.status(409).json({ message: availability.message });
    }
    if (
      availability.requiresBlockConfirmation &&
      client_data.confirm_block_removal !== true
    ) {
      return res.status(409).json({
        code: "BLOCK_REMOVAL_CONFIRMATION_REQUIRED",
        requiresBlockConfirmation: true,
        message:
          "Creating this booking will delete the incompatible holdings listed below. Continue?",
        blocksToRemove: availability.blocksToRemove,
      });
    }
    const day_result = availability.stats;

    let event = await Event.create(new_event);
    // A confirmed booking overrides only blocks that are incompatible with the booking rules.
    await removeBlocksOverlappingEvent(event);

    if (client_data.selected) {
      await CancelEventModel.updateOne(
        {
          eventId: client_data.selected,
        },
        { $set: { reScheduledEventId: event._id } },
      );
    }

    let event_date = await EventDate.findOne({
      date: {
        $gte: new Date(`${new_event.date}T00:00:00.000Z`),
        $lte: new Date(`${new_event.date}T23:59:59.000Z`),
      },
    });
    if (!event_date) {
      event_date = await EventDate.create({
        ...day_result,
        blocks: [],
        events: [event._id],
        date: new Date(`${new_event.date}T00:00:00.000Z`),
      });
    } else {
      event_date.events.push(event._id);
      event_date.mainhall_stat = day_result.mainhall_stat;
      event_date.minihall_stat = day_result.minihall_stat;
      await event_date.save();
    }

    await refreshDateBlocks(new_event.date);
    await refreshDateEventStats(new_event.date);

    afterCommit(() => sendEventCreationNotification(event));

    return res.status(201).json({ message: "event created" });
  });
};

export const updateEvent = async (req, res) => {
  const { id } = req.params;
  validateBooking(req.body, true);
  if (Object.keys(req.body).some((k) => !bookingFields.includes(k)))
    invalid("Invalid booking update fields.");
  return await bookingTransaction(res, async (res, afterCommit) => {
    const matching_event = await Event.findById(id);
    if (!matching_event) {
      return res
        .status(404)
        .json({ message: "Updation Failed : Event not found" });
    }

    if (matching_event.cancelled) {
      return res
        .status(409)
        .json({ message: "Cancelled events cannot be updated" });
    }

    if (
      req.userRole === "staff" &&
      Date.now() >= new Date(matching_event.createdAt).setHours(24, 0, 0, 0)
    ) {
      return res
        .status(403)
        .json({ message: "Updation Failed : Permission Denied" });
    }

    await lockBookingDate(matching_event.date);
    const { start_time, end_time, stage, ...rest } = req.body;

    const nextStart = start_time
      ? new Date(start_time)
      : matching_event.start_time;
    const nextEnd = end_time ? new Date(end_time) : matching_event.end_time;
    const nextStage = stage || matching_event.stage;

    sameBookingDay(matching_event.date, nextStart, nextEnd);
    const availabilityChanged = Boolean(start_time || end_time || stage);

    const updateData = { ...rest };
    // Financial records are append-only and cannot be replaced through event editing.
    if (
      Object.keys(updateData).some((key) =>
        /^(payment|addon_charges|total_amount|paid_amount|remaining_amount|payment_type|payment_mode)(\.|$)/.test(
          key,
        ),
      )
    ) {
      return res
        .status(400)
        .json({ message: "Financial records cannot be edited" });
    }
    // Moving dates is a separate rescheduling operation, not a direct edit.
    if (rest.date !== undefined && rest.date !== matching_event.date) {
      return res
        .status(400)
        .json({ message: "Use rescheduling to change the event date" });
    }
    delete updateData.date;
    delete updateData.confirm_block_removal;
    // These fields must not bypass availability validation or cancellation.
    delete updateData.before_buffer_hours;
    delete updateData.after_buffer_hours;
    delete updateData.before_buffer_minutes;
    delete updateData.after_buffer_minutes;
    delete updateData.cancelled;
    if (
      Object.keys(updateData).some((key) =>
        /^(date|stage|start_time|end_time|before_buffer_minutes|after_buffer_minutes|cancelled)\./.test(
          key,
        ),
      )
    ) {
      return res.status(400).json({ message: "Invalid booking update fields" });
    }
    if (start_time) updateData.start_time = nextStart;
    if (end_time) updateData.end_time = nextEnd;
    if (stage) updateData.stage = nextStage;

    // Preserve and update the nested contact details using the existing form fields.
    const contactDetails = matching_event.contact_details?.toObject?.() || {
      ...(matching_event.contact_details || {}),
    };
    for (const key of [
      "booker_name",
      "address",
      "phone_number_1",
      "phone_number_2",
    ]) {
      if (Object.prototype.hasOwnProperty.call(updateData, key)) {
        contactDetails[key] = updateData[key];
        delete updateData[key];
      }
    }
    if (
      ["booker_name", "address", "phone_number_1", "phone_number_2"].some(
        (key) => Object.prototype.hasOwnProperty.call(req.body, key),
      )
    ) {
      updateData.contact_details = contactDetails;
    }

    if (availabilityChanged) {
      const availability = await checkEventAvailability({
        date: matching_event.date,
        stage: nextStage,
        start_time: nextStart,
        end_time: nextEnd,
        excludeEventId: matching_event._id,
      });
      if (!availability.available) {
        return res.status(409).json({ message: availability.message });
      }
      if (
        availability.requiresBlockConfirmation &&
        req.body.confirm_block_removal !== true
      ) {
        return res.status(409).json({
          code: "BLOCK_REMOVAL_CONFIRMATION_REQUIRED",
          requiresBlockConfirmation: true,
          message:
            "Updating this booking will delete the incompatible holdings listed below. Continue?",
          blocksToRemove: availability.blocksToRemove,
        });
      }
    }

    await Event.updateOne(
      { _id: id },
      { $set: updateData },
      { runValidators: true },
    );
    if (availabilityChanged) {
      await removeBlocksOverlappingEvent({
        date: matching_event.date,
        stage: nextStage,
        start_time: nextStart,
        end_time: nextEnd,
      });
      await refreshDateBlocks(matching_event.date);
      await refreshDateEventStats(matching_event.date);
    }
    return res.json({ message: "Updation Successfull" });
  });
};

export const getEvent = async (req, res) => {
  let { id } = req.params;
  if (req.query.date) {
    let event = (
      await Event.aggregate([
        { $match: { _id: new mongoose.Types.ObjectId(id) } },
        {
          $addFields: {
            booker_name: "$contact_details.booker_name",
            address: "$contact_details.address",
            phone_number_1: "$contact_details.phone_number_1",
            phone_number_2: "$contact_details.phone_number_2",
            crossedMidnight: {
              $gte: [
                "$$NOW",
                {
                  $dateAdd: {
                    startDate: {
                      $dateTrunc: {
                        date: "$createdAt",
                        unit: "day",
                      },
                    },
                    unit: "day",
                    amount: 1,
                  },
                },
              ],
            },
          },
        },
        {
          $project: {
            payment: 0,
            timeline: 0,
            contact_details: 0,
          },
        },
      ])
    )[0];
    if (!event) return res.status(404).json({ message: "Event not found" });
    return res.json({ event });
  }
  let event = (
    await Event.aggregate([
      { $match: { _id: new mongoose.Types.ObjectId(id) } },
      {
        $addFields: {
          crossedMidnight: {
            $gte: [
              "$$NOW",
              {
                $dateAdd: {
                  startDate: {
                    $dateTrunc: {
                      date: "$createdAt",
                      unit: "day",
                    },
                  },
                  unit: "day",
                  amount: 1,
                },
              },
            ],
          },
        },
      },
    ])
  )[0];
  if (!event) return res.status(404).json({ message: "Event not found" });
  if (event?.payment?.payment_timeline) {
    event.payment.payment_timeline = event.payment.payment_timeline.map(
      (entry) => ({
        ...entry,
        recorded_by: getPaymentRecorder(entry),
      }),
    );
  }
  return res.json({ event });
};

export const getEvents = async (req, res) => {
  const events = await Event.find();
  res.status(200).json({ message: "success", events });
};

export const getSearch = async (req, res) => {
  text(req.query.query, "search query", false, 200);
  let query_words = req.query.query.trim().split(/\s+/);
  let query_condition = query_words.map((word) => {
    let or = [
      { event_name: { $regex: literalRegex(word), $options: "i" } },
      {
        "contact_details.booker_name": {
          $regex: literalRegex(word),
          $options: "i",
        },
      },
    ];
    if (!Number.isNaN(Number(word))) or.push({ booking_number: Number(word) });
    return { $or: or };
  });
  let events = await Event.aggregate([
    {
      $match: {
        $and: query_condition,
      },
    },
    {
      $project: {
        _id: 1,
        booking_number: 1,
        event_name: 1,
        event: 1,
        booker_name: "$contact_details.booker_name",
      },
    },
  ]);
  return res.json({ events });
};

export const deleteEvent = async (req, res) => {
  const { id } = req.params;
  return await bookingTransaction(res, async (res, afterCommit) => {
    const event = await Event.findById(id).select("date");
    if (!event) return res.status(404).json({ message: "Event not found" });
    await lockBookingDate(event.date);
    await Event.deleteOne({ _id: id });
    await EventDate.updateOne(
      {
        date: {
          $gte: new Date(`${event.date}T00:00:00.000Z`),
          $lte: new Date(`${event.date}T23:59:59.999Z`),
        },
      },
      { $pull: { events: id } },
    );
    await refreshDateBlocks(event.date);
    await refreshDateEventStats(event.date);
    return res.status(200).json({ message: "success" });
  });
};

export const finalizeAmount = async (req, res) => {
  const data = validateInitialPayment(req.body, true);
  const user = await User.findById(req.userId).select("username");
  if (!user) return res.status(401).json({ message: "User not found" });
  const result = await Event.updateOne(
    {
      _id: req.params.id,
      cancelled: { $ne: true },
      "payment.total_amount": null,
      "payment.payment_timeline.0": { $exists: false },
    },
    {
      $set: { payment: initialPayment(data, user.username) },
      $push: {
        timeline: {
          username: user.username,
          date: new Date(),
          note: "Amount finalized",
        },
      },
    },
    { runValidators: true },
  );
  if (!result.matchedCount) {
    if (!(await Event.exists({ _id: req.params.id })))
      return res.status(404).json({ message: "Event not found" });
    return res.status(409).json({
      message: "Event cancelled or amount already finalized",
    });
  }
  return res.json({ message: "Amount finalized" });
};

export const addPayment = async (req, res) => {
  const eventId = req.params.id;
  const { payment_type, payment_mode, paid_amount } = req.body;
  const paid = toPaise(paid_amount, "Payment or discount amount");
  if (!["partial", "final", "discount"].includes(payment_type))
    return res.status(400).json({ message: "Invalid payment type" });
  if (payment_type !== "discount" && !paymentModes.includes(payment_mode))
    return res.status(400).json({ message: "Invalid payment mode" });
  const user = await User.findById(req.userId).select("username -_id");
  if (!user) return res.status(401).json({ message: "User not found" });
  const event = await Event.findById(eventId).select(
    "payment.total_amount payment.remaining_amount payment.payment_settled cancelled",
  );
  if (!event) return res.status(404).json({ message: "Event not found" });
  if (event.cancelled || event.payment.payment_settled)
    return res.status(409).json({
      message:
        "Cancelled or settled events cannot receive payments or discounts",
    });
  if (event.payment.total_amount == null)
    return res.status(409).json({ message: "Finalize the event amount first" });
  const previous = event.payment.remaining_amount;
  let balance;
  try {
    balance = toPaise(previous, "Stored balance", true);
  } catch {
    return res.status(409).json({ message: "Stored balance requires review" });
  }
  if (paid > balance)
    return res
      .status(400)
      .json({ message: "Amount cannot exceed outstanding balance" });
  if (payment_type === "final" && paid !== balance)
    return res
      .status(400)
      .json({ message: "Final payment must equal outstanding balance" });
  const remaining = balance - paid;
  const entry = {
    payment_type:
      payment_type === "discount"
        ? "discount"
        : remaining === 0
          ? "final"
          : "partial",
    paid_amount: paid / 100,
    recorded_by: { username: user.username, date: new Date() },
  };
  if (payment_type !== "discount") entry.payment_mode = payment_mode;
  // Compare-and-set: a concurrent payment or cancellation invalidates this write.
  const result = await Event.updateOne(
    {
      _id: eventId,
      cancelled: { $ne: true },
      "payment.payment_settled": { $ne: true },
      "payment.remaining_amount": previous,
      "payment.total_amount": { $gt: 0 },
    },
    {
      $set: {
        "payment.remaining_amount": remaining / 100,
        "payment.payment_settled": remaining === 0,
      },
      $push: { "payment.payment_timeline": entry },
    },
    { runValidators: true },
  );
  if (!result.matchedCount)
    return res.status(409).json({
      message:
        "Event balance or status changed. Refresh before submitting again.",
    });
  return res.json({ message: "payment updated" });
};

export const addDiscount = async (req, res) => {};

export const getCharges = async (req, res) => {
  let charges = await Event.findById(req.params.id).select(
    "addon_charges -_id",
  );
  if (!charges) return res.status(404).json({ message: "Event not found" });
  res.json({ charges });
};

export const createCharges = async (req, res) => {
  const { items } = req.body;
  if (!Array.isArray(items) || !items.length)
    return res.status(400).json({ message: "Add at least one new charge" });
  const additions = items.map((item) => {
    if (typeof item?.charge_name !== "string" || !item.charge_name.trim())
      throw new AppError("Charge name required", 400);
    return {
      charge_name: item.charge_name.trim(),
      amount: toPaise(item.amount, "Charge amount") / 100,
    };
  });
  const event = await Event.findById(req.params.id)
    .select("addon_charges cancelled")
    .lean();
  if (!event) return res.status(404).json({ message: "Event not found" });
  if (event.cancelled)
    return res.status(409).json({ message: "Event cancelled" });
  const old = event.addon_charges || {};
  const previous = old.total_amount ?? 0;
  const sum = additions.reduce((n, item) => n + toPaise(item.amount), 0);
  const total = toPaise(previous, "Stored add-on total", true) + sum;
  toPaise(total / 100, "New add-on total");
  const result = await Event.updateOne(
    {
      _id: req.params.id,
      cancelled: { $ne: true },
      "addon_charges.total_amount": old.total_amount ?? null,
    },
    {
      $push: { "addon_charges.items": { $each: additions } },
      $set: {
        "addon_charges.total_amount": total / 100,
        "addon_charges.remaining_amount": total / 100,
      },
    },
    { runValidators: true },
  );
  if (!result.matchedCount)
    return res.status(409).json({
      message: "Charges or event status changed. Refresh before retrying.",
    });
  return res.json({ message: "Charges recorded" });
};

export const cancelEvent = async (req, res) => {
  return await bookingTransaction(res, async (res, afterCommit) => {
    const { id } = req.params;
    let event = await Event.findById(id).select(
      "_id stage date booking_number payment cancelled",
    );
    if (!event) return res.status(404).json({ message: "Event not found" });
    if (event.cancelled)
      return res.status(409).json({ message: "Event already cancelled" });
    await lockBookingDate(event.date);
    let { username } = await User.findOne({ _id: req.userId }).select(
      "username",
    );
    const { refundAmount, reScheduled, reasonNote } = req.body;
    if (
      !["string", "number"].includes(typeof refundAmount) ||
      !/^\d+(?:\.\d{0,2})?$/.test(String(refundAmount)) ||
      !Number.isFinite(Number(refundAmount))
    )
      invalid("Invalid refund amount.");
    if (typeof reScheduled !== "boolean") invalid("Invalid reschedule flag.");
    text(reasonNote, "reason note", true, 2000);
    const paid = event.payment.payment_timeline.reduce(
      (sum, p) =>
        sum +
        (p.payment_type === "discount" ? 0 : Math.round(p.paid_amount * 100)),
      0,
    );
    if (Math.round(Number(refundAmount) * 100) > Math.max(0, paid))
      invalid("Refund exceeds amount paid.");
    await Event.findByIdAndUpdate(id, { $set: { cancelled: true } });
    let cancelled_data = await CancelEventModel.create({
      ...pick(req.body, ["refundAmount", "reScheduled", "reasonNote"]),
      eventId: id,
      cancelledBy: username,
    });
    let message_utils = {
      booking_number: event.booking_number,
      event_date: event.date,
      reScheduled: cancelled_data.reScheduled,
      reason_note: cancelled_data.reasonNote || "Not Provided",
      author: cancelled_data.cancelledBy,
      total_event_amount: event.payment.total_amount ?? null,
      client_paid_amount: event.payment.payment_timeline.reduce(
        (total, item) => {
          if (item.payment_type !== "discount") total += item.paid_amount;
          return total;
        },
        0,
      ),
      refunded_amount: cancelled_data.refundAmount,
    };
    await refreshDateBlocks(event.date);
    await refreshDateEventStats(event.date);
    afterCommit(() => sendEventCancellationNotification(message_utils));
    return res.json({ message: "Event Cancelled" });
  });
};

export const getCancelledEvents = async (req, res) => {
  let cancelled_events = await CancelEventModel.aggregate([
    {
      $match: {
        reScheduled: true,
        $or: [
          { reScheduledEventId: { $exists: false } },
          { reScheduledEventId: null },
        ],
      },
    },
    {
      $lookup: {
        from: "events",
        localField: "eventId",
        foreignField: "_id",
        as: "event",
      },
    },
    { $unwind: "$event" },
    {
      $project: {
        "event._id": 1,
        "event.booking_number": 1,
        "event.date": 1,
        "event.event": 1,
        "event.event_name": 1,
        booker_name: "$event.contact_details.booker_name",
        number_1: "$event.contact_details.phone_number_1",
        number_2: "$event.contact_details.phone_number_2",
      },
    },
  ]);
  return res.json({ events: cancelled_events });
};

export const getEventCancelData = async (req, res) => {
  let { id: eventId } = req.params;
  let cancel_data = (
    await CancelEventModel.aggregate([
      { $match: { eventId: new mongoose.Types.ObjectId(eventId) } },
      {
        $lookup: {
          from: "events",
          localField: "reScheduledEventId",
          foreignField: "_id",
          as: "reScheduledEvent",
        },
      },
      {
        $unwind: {
          path: "$reScheduledEvent",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $project: {
          refundAmount: 1,
          reScheduled: 1,
          reasonNote: 1,
          createdAt: 1,
          cancelledBy: 1,
          "reScheduledEvent._id": 1,
          "reScheduledEvent.date": 1,
          "reScheduledEvent.booking_number": 1,
        },
      },
    ])
  )[0];
  if (!cancel_data)
    return res
      .status(404)
      .json({ message: "Requested cancelled event data not found" });

  return res.json({ data: cancel_data });
};

export const getSourceDetail = async (req, res) => {
  let source_data = (
    await CancelEventModel.aggregate([
      {
        $match: {
          reScheduledEventId: new mongoose.Types.ObjectId(
            req.params.reScheduledEventId,
          ),
        },
      },
      {
        $lookup: {
          from: "events",
          localField: "eventId",
          foreignField: "_id",
          as: "data",
        },
      },
      { $unwind: "$data" },
      {
        $addFields: {
          booking_number: "$data.booking_number",
        },
      },
      {
        $project: {
          booking_number: 1,
        },
      },
    ])
  )[0];
  return res.json({ source_data: source_data?.booking_number || null });
};

export const getEventsExcel = async (req, res) => {
  dateRange(req.query);
  let { start_date, end_date } = req.query;
  let events = await Event.aggregate([
    {
      $match: {
        start_time: {
          $gte: new Date(`${start_date}T00:00:00.000Z`),
          $lte: new Date(`${end_date}T23:59:59.999Z`),
        },
      },
    },
    {
      $lookup: {
        from: "cancelevents",
        localField: "_id",
        foreignField: "eventId",
        as: "cancel_data",
      },
    },
    {
      $unwind: {
        path: "$cancel_data",
        preserveNullAndEmptyArrays: true,
      },
    },
    {
      $addFields: {
        reScheduled: {
          $cond: [
            {
              $and: [
                { $eq: ["$cancel_data.reScheduled", true] },
                { $ifNull: ["$cancel_data.reScheduledEventId", false] },
              ],
            },
            true,
            false,
          ],
        },
      },
    },
    {
      $project: { cancel_data: 0 },
    },
  ]);

  if (!events.length)
    return res.status(404).json({
      message: "Excel creation cancelled : No event found on this date range",
    });

  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet("Events");
  worksheet.columns = [
    { header: "Booking Number", key: "booking_number", width: 15 },
    { header: "Date", key: "date", width: 15 },
    { header: "Start Time", key: "start_time", width: 15 },
    { header: "End Time", key: "end_time", width: 15 },
    { header: "Customer", key: "booker_name", width: 20 },
    { header: "Mobile Number", key: "phone_number", width: 30 },
    { header: "Address", key: "address", width: 40 },
    { header: "Hall", key: "hall", width: 15 },
    { header: "Event", key: "event", width: 15 },
    { header: "Total Amount", key: "total_amount", width: 15 },
    { header: "Paid Amount", key: "paid_amount", width: 15 },
    { header: "Discount Amount", key: "discount_amount", width: 15 },
    { header: "Balance", key: "balance_amount", width: 15 },
    { header: "Event Status", key: "event_status", width: 15 },
  ];

  events.forEach((event) => {
    worksheet.addRow({
      booking_number: event.booking_number,
      date: event.date,
      start_time: dayjs(event.start_time).format("hh:mm a"),
      end_time: dayjs(event.end_time).format("hh:mm a"),
      booker_name: event.contact_details.booker_name,
      phone_number: `${event.contact_details.phone_number_1}, ${event.contact_details.phone_number_2}`,
      address: event.contact_details.address,
      hall: event.stage
        .split("_")
        .map((word) => word[0].toUpperCase() + word.slice(1))
        .join(" "),
      event: event.event,
      total_amount: event.payment.total_amount ?? "Not finalized",
      paid_amount: event.payment.payment_timeline.reduce((total, item) => {
        if (item.payment_type !== "discount") total += item.paid_amount;
        return total;
      }, 0),
      discount_amount: event.payment.payment_timeline.reduce((total, item) => {
        if (item.payment_type === "discount") total += item.paid_amount;
        return total;
      }, 0),
      balance_amount: event.payment.remaining_amount ?? "Not finalized",
      event_status: event.reScheduled
        ? "Rescheduled"
        : event.cancelled
          ? "Cancelled"
          : new Date() > event.end_time
            ? "Completed"
            : "Pending",
    });
  });

  const buffer = await workbook.xlsx.writeBuffer();
  res.setHeader(
    "Content-Type",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  );

  res.setHeader(
    "Content-Disposition",
    "attachment; filename=events-report.xlsx",
  );

  res.end(Buffer.from(buffer));
};

export const getPaymentsExcel = async (req, res) => {
  dateRange(req.query);
  let { start_date, end_date } = req.query;

  let convertToUpperCase = (value) => {
    if (!value) return "-";
    return value
      .split("_")
      .map((word) => word[0].toUpperCase() + word.slice(1))
      .join(" ");
  };

  let events = await Event.aggregate([
    {
      $match: {
        start_time: {
          $gte: new Date(`${start_date}T00:00:00.000Z`),
          $lte: new Date(`${end_date}T23:59:59.999Z`),
        },
      },
    },
    {
      $project: {
        date: 1,
        booking_number: 1,
        customer_name: "$contact_details.booker_name",
        payment: 1,
      },
    },
  ]);
  if (!events.length)
    return res.status(404).json({
      message: "Excel creation cancelled : No event found on this date range",
    });

  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet("Payments");
  worksheet.columns = [
    { header: "Payment Date", key: "date", width: 15 },
    { header: "Booking Number", key: "booking_number", width: 15 },
    { header: "Customer Name", key: "customer_name", width: 20 },
    { header: "Event Date", key: "event_date", width: 15 },
    { header: "Payment Type", key: "payment_type", width: 15 },
    { header: "Payment Mode", key: "payment_mode", width: 15 },
    { header: "Amount", key: "amount", width: 15 },
    { header: "Remarks", key: "remarks", width: 25 },
  ];

  events.forEach((event) => {
    event.payment.payment_timeline.forEach((payment) => {
      worksheet.addRow({
        date: getPaymentRecorder(payment)?.date
          ? dayjs(getPaymentRecorder(payment).date).format("DD-MM-YYYY")
          : "-",
        booking_number: event.booking_number,
        customer_name: convertToUpperCase(event.customer_name),
        event_date: event.date,
        payment_type: convertToUpperCase(payment.payment_type),
        payment_mode: convertToUpperCase(payment.payment_mode),
        amount: payment.paid_amount,
      });
    });
  });
  const buffer = await workbook.xlsx.writeBuffer();
  res.setHeader(
    "Content-Type",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  );

  res.setHeader(
    "Content-Disposition",
    "attachment; filename=payments-report.xlsx",
  );

  res.end(Buffer.from(buffer));
};
