import {
  pick,
  text,
  email,
  phone,
  hall,
  timestamp,
  dateOnly,
  invalid,
  literalRegex,
} from "../utils/requestValidation.js";
import Enquiry from "../models/EnquriyModel.js";
import { sendEnquiryNotification } from "../utils/resendEmailService.js";

export const createEnquiry = async (req, res) => {
  const b = req.body;
  text(b.name, "name");
  email(b.email, "email", true);
  phone(b.contact_number, "contact number");
  hall(b.stage);
  text(b.event, "event");
  if (typeof b.event_date === "string" && b.event_date.length === 10)
    dateOnly(b.event_date);
  else timestamp(b.event_date, "event date");
  let event_date = new Date(b.event_date);
  let new_enquriy = await Enquiry.create({
    ...pick(b, ["name", "email", "contact_number", "stage", "event"]),
    event_date,
  });
  void sendEnquiryNotification(new_enquriy);
  console.log("new enquiry created");
  res.status(201).json({ message: "Enquiry Submitted" });
};

export const getEnquiries = async (req, res) => {
  let { filter, query } = req.query;
  if (query !== undefined && query !== "")
    text(query, "search query", false, 200);
  let enquiries = [];
  switch (filter) {
    case "all":
      let db_query = {};
      if (query) db_query.name = { $regex: literalRegex(query), $options: "i" };
      enquiries = await Enquiry.find(db_query)
        .sort({ read: 1, createdAt: -1 })
        .select("-updatedAt -__v");
      return res.json({ enquiries });
    default:
      return res.status(400).json({ message: "Invalid filter option" });
  }
};

export const updateEnquiry = async (req, res) => {
  let { id } = req.params;
  if (typeof req.body.read !== "boolean") invalid("Invalid read status.");
  let updated_enquiry = await Enquiry.findByIdAndUpdate(
    id,
    { read: req.body.read },
    { new: true },
  );
  if (!updated_enquiry)
    return res.status(404).json({ message: "Enquiry not found" });
  return res.json({ updated_enquiry });
};
