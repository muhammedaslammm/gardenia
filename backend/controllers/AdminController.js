import { pick, text, email, phone } from "../utils/requestValidation.js";
import Job from "../models/JobModel.js";

const jobData = (body, create) => {
  const data = pick(body, [
    "title",
    "description",
    "job_type",
    "enquiry_email",
    "enquiry_phone",
  ]);
  for (const k of ["title", "description", "job_type"])
    text(data[k], k, false, k === "description" ? 10000 : 500);
  if (create || Object.hasOwn(data, "enquiry_email"))
    email(data.enquiry_email, "enquiry email");
  if (create || Object.hasOwn(data, "enquiry_phone"))
    phone(data.enquiry_phone, "enquiry phone");
  return data;
};
export const createJob = async (req, res) => {
  const data = jobData(req.body, true);
  await Job.create(data);
  const jobs = await Job.find();
  res
    .status(201)
    .json({ message: `${data.title} job successfully created`, jobs });
};

export const updateJob = async (req, res) => {
  const { id } = req.params;
  const data = jobData(req.body, false);
  const result = await Job.updateOne(
    { _id: id },
    { $set: data },
    { runValidators: true },
  );
  if (!result.matchedCount)
    return res.status(404).json({ message: "Job not found" });
  const jobs = await Job.find();
  res.status(200).json({ message: "Job successfully updated", jobs });
};

export const deleteJob = async (req, res) => {
  const { id } = req.params;
  const result = await Job.deleteOne({ _id: id });
  if (!result.deletedCount)
    return res.status(404).json({ message: "Job not found" });
  const jobs = await Job.find();
  res.status(200).json({ message: "Job successfully deleted", jobs });
};
export const getJobs = async (req, res) => {
  const jobs = await Job.find();
  res.status(200).json({ success: true, jobs });
};
