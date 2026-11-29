import {
  pick,
  text,
  email,
  phone,
  invalid,
} from "../utils/requestValidation.js";
import AppError from "../utils/AppError.js";
import Job from "../models/JobModel.js";

const jobData = (body, create) => {
  const data = pick(body, [
    "title",
    "description",
    "job_type",
    "enquiry_email",
    "enquiry_phone",
  ]);
  for (const k of Object.keys(data))
    if (typeof data[k] === "string") data[k] = data[k].trim();
  for (const k of ["title", "description", "job_type"])
    text(data[k], k, false, k === "description" ? 10000 : 500);
  if (
    !["Full Time", "Part Time", "Intern", "Trainee", "Freelance"].includes(
      data.job_type,
    )
  )
    invalid("Invalid job type.");
  if (create || Object.hasOwn(data, "enquiry_email"))
    email(data.enquiry_email, "enquiry email");
  if (create || Object.hasOwn(data, "enquiry_phone"))
    phone(data.enquiry_phone, "enquiry phone", true);
  if (Object.hasOwn(data, "enquiry_phone") && !data.enquiry_phone)
    data.enquiry_phone = null;
  return data;
};
export const createJob = async (req, res) => {
  const data = jobData(req.body, true);
  try {
    await Job.create(data);
  } catch (error) {
    if (error.code === 11000)
      throw new AppError("A job with this title already exists.", 409);
    throw error;
  }
  const jobs = await Job.find().sort({ createdAt: -1 });
  res
    .status(201)
    .json({ message: `${data.title} job successfully created`, jobs });
};

export const updateJob = async (req, res) => {
  const { id } = req.params;
  const data = jobData(req.body, false);
  let result;
  try {
    result = await Job.updateOne(
      { _id: id },
      { $set: data },
      { runValidators: true },
    );
  } catch (error) {
    if (error.code === 11000)
      throw new AppError("A job with this title already exists.", 409);
    throw error;
  }
  if (!result.matchedCount)
    return res.status(404).json({ message: "Job not found" });
  const jobs = await Job.find().sort({ createdAt: -1 });
  res.status(200).json({ message: "Job successfully updated", jobs });
};

export const deleteJob = async (req, res) => {
  const { id } = req.params;
  const result = await Job.deleteOne({ _id: id });
  if (!result.deletedCount)
    return res.status(404).json({ message: "Job not found" });
  const jobs = await Job.find().sort({ createdAt: -1 });
  res.status(200).json({ message: "Job successfully deleted", jobs });
};
export const getJobs = async (req, res) => {
  const jobs = await Job.find().sort({ createdAt: -1 });
  res.status(200).json({ success: true, jobs });
};
