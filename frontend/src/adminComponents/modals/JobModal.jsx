import { useRef, useState } from "react";
import { Spinner, Warning, X } from "phosphor-react";
const input =
  "w-full bg-white text-sm border border-neutral-300 outline-none focus:border-green-900 p-2.5";
const types = ["Full Time", "Part Time", "Intern", "Trainee", "Freelance"];
export default function JobModal({ mode, job, saving, mutate, close }) {
  const deleting = mode === "delete",
    editing = mode === "edit";
  const [values, setValues] = useState({
    title: job?.title ?? "",
    description: job?.description ?? "",
    job_type: job?.job_type ?? "",
    enquiry_email: job?.enquiry_email ?? "gardeniaconventioncenter@gmail.com",
    enquiry_phone: String(job?.enquiry_phone ?? ""),
  });
  const [error, setError] = useState("");
  const busy = useRef(false);
  const change = (e) =>
    setValues((v) => ({ ...v, [e.target.name]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault();
    if (busy.current) return;
    setError("");
    const body = Object.fromEntries(
      Object.entries(values).map(([k, v]) => [k, v.trim()]),
    );
    if (
      !deleting &&
      (!body.title || !body.description || !types.includes(body.job_type))
    ) {
      setError("Enter a title, description and job type.");
      return;
    }
    busy.current = true;
    try {
      if (
        await mutate(
          deleting ? "DELETE" : editing ? "PUT" : "POST",
          job?._id,
          deleting ? undefined : body,
        )
      )
        close();
    } catch (err) {
      setError(err.message);
    } finally {
      busy.current = false;
    }
  };
  const cancel = () => {
    if (!busy.current) close();
  };
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="job-modal-title"
      className="w-[40rem] max-w-[95vw] max-h-[90vh] overflow-y-auto bg-white py-4 px-6 mb-[2rem] font--inter-tight"
    >
      <div className="flex justify-between items-center gap-3">
        <h2
          id="job-modal-title"
          className="text-[1.6rem] font-medium font--dm-serif-display"
        >
          {deleting ? "Delete Job" : editing ? "Update Job" : "Create New Job"}
        </h2>
        <button
          type="button"
          aria-label="Close"
          disabled={saving}
          onClick={cancel}
        >
          <X size={21} className="text-red-700 cursor-pointer" />
        </button>
      </div>
      <form onSubmit={submit} className="flex flex-col gap-6">
        <p>
          {deleting
            ? `Delete ${job.title} from the Careers page?`
            : editing
              ? "Update the details of this job opening."
              : "Enter the details of the job opening to publish on the Careers page."}
        </p>
        {deleting ? (
          <div className="flex items-start gap-3 border border-red-300 bg-red-50 p-3 text-sm text-red-900">
            <Warning size={20} className="shrink-0" />
            <div>
              <div className="font-semibold">This action cannot be undone.</div>
              <p>The job opening will be permanently deleted.</p>
            </div>
          </div>
        ) : (
          <fieldset disabled={saving} className="min-w-0 space-y-4">
            <label className="flex flex-col gap-1">
              Job Title
              <input
                autoFocus
                required
                maxLength={500}
                name="title"
                value={values.title}
                onChange={change}
                className={input}
                placeholder="Eg: Manager"
              />
            </label>
            <label className="flex flex-col gap-1">
              Description
              <textarea
                required
                maxLength={10000}
                rows={5}
                name="description"
                value={values.description}
                onChange={change}
                className={input}
              />
            </label>
            <label className="flex flex-col gap-1">
              Job Type
              <select
                required
                name="job_type"
                value={values.job_type}
                onChange={change}
                className={input}
              >
                <option value="" disabled>
                  Select a job type
                </option>
                {types.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              Enquiry Email
              <input
                required
                type="email"
                maxLength={254}
                name="enquiry_email"
                value={values.enquiry_email}
                onChange={change}
                className={input}
              />
            </label>
            <label className="flex flex-col gap-1">
              Enquiry Phone Number (Optional)
              <input
                type="tel"
                inputMode="numeric"
                pattern="[0-9]{10}"
                maxLength={10}
                name="enquiry_phone"
                value={values.enquiry_phone}
                onChange={change}
                className={input}
              />
            </label>
          </fieldset>
        )}
        {error && (
          <p
            role="alert"
            className="text-sm text-red-800 border border-red-200 bg-red-50 p-3"
          >
            {error}
          </p>
        )}
        <div className="flex gap-3 mt-2">
          <button
            type="button"
            disabled={saving}
            onClick={cancel}
            className="border border-neutral-400 px-4 py-2 cursor-pointer disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className={`flex-1 text-white font-semibold py-2 cursor-pointer disabled:opacity-60 ${deleting ? "bg-red-800 hover:bg-red-700" : "bg-green-900 hover:bg-green-800"}`}
          >
            {saving ? (
              <span className="flex justify-center items-center gap-2">
                {deleting ? "Deleting" : "Saving"}
                <Spinner size={20} className="animate-spin" />
              </span>
            ) : deleting ? (
              "Delete Job"
            ) : editing ? (
              "Update Job"
            ) : (
              "Create Job"
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
