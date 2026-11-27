import Job from "../models/JobModel.js";

export const createJob = async (req, res) => {
  const data = req.body;
  await Job.create(data);
  const jobs = await Job.find();
  res
    .status(200)
    .json({ message: `${data.title} job successfully created`, jobs });
};

export const updateJob = async (req, res) => {
  const { id } = req.params;
  const data = req.body;
  await Job.updateOne({ _id: id }, data);
  const jobs = await Job.find();
  res.status(200).json({ message: "Job successfully updated", jobs });
};

export const deleteJob = async (req, res) => {
  const { id } = req.params;
  await Job.deleteOne({ _id: id });
  const jobs = await Job.find();
  res.status(200).json({ message: "Job successfully deleted", jobs });
};
export const getJobs = async (req, res) => {
  const jobs = await Job.find();
  res.status(200).json({ success: true, jobs });
};
