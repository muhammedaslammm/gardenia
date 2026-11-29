import { PencilSimpleLine, Trash } from "phosphor-react";
export default function Job({ job, update, deleteJob }) {
  return (
    <article className="bg-white border border-neutral-300 p-4 sm:p-5 space-y-4 text-sm min-w-0">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h2 className="font-semibold text-base break-words min-w-0">
          {job.title}
        </h2>
        <span className="bg-green-100 text-green-900 px-2 py-1 text-xs font-medium">
          {job.job_type}
        </span>
      </div>
      <p className="whitespace-pre-wrap break-words text-neutral-700">
        {job.description}
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="min-w-0">
          <div className="text-neutral-500">Enquiry email</div>
          <a
            className="text-green-900 hover:underline break-all"
            href={`mailto:${job.enquiry_email}`}
          >
            {job.enquiry_email}
          </a>
        </div>
        <div>
          <div className="text-neutral-500">Enquiry phone</div>
          {job.enquiry_phone ? (
            <a
              className="text-green-900 hover:underline"
              href={`tel:${job.enquiry_phone}`}
            >
              {job.enquiry_phone}
            </a>
          ) : (
            "Not provided"
          )}
        </div>
        <div>
          <div className="text-neutral-500">Job type</div>
          <div>{job.job_type}</div>
        </div>
      </div>
      <div className="border-t border-neutral-200 pt-3 flex flex-wrap justify-end gap-2">
        <button
          type="button"
          onClick={() => update(job)}
          className="border border-neutral-300 px-3 py-2 flex items-center gap-2 text-green-900 hover:bg-green-50 cursor-pointer"
        >
          <PencilSimpleLine size={16} /> Edit Job
        </button>
        <button
          type="button"
          onClick={() => deleteJob(job)}
          className="border border-red-300 px-3 py-2 flex items-center gap-2 text-red-800 hover:bg-red-50 cursor-pointer"
        >
          <Trash size={16} /> Delete
        </button>
      </div>
    </article>
  );
}
