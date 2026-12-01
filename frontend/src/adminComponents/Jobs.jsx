import { useState } from "react";
import { createPortal } from "react-dom";
import { Plus } from "phosphor-react";
import useJobs from "../hooks/useJobs";
import Empty from "./Empty";
import Job from "./Job";
import JobModal from "./modals/JobModal";

export default function Jobs() {
  const { jobs, loading, error, retry, saving, mutate } = useJobs();
  const [modal, setModal] = useState(null);
  const [query, setQuery] = useState("");
  const [type, setType] = useState("");
  const filtered = (jobs || []).filter(
    (j) =>
      (!type || j.job_type === type) &&
      `${j.title} ${j.description}`
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  return (
    <main className="flex flex-col gap-4 font--inter-tight">
      <h1>Jobs</h1>
      <div className="w-full max-w-4xl flex flex-col gap-4">
        <div>
          <h1 className="text-xl font-semibold">Manage Job Vacancies</h1>
          <p className="text-sm text-neutral-600">
            Create and manage job vacancies displayed on your website.
          </p>
        </div>
        <div className="flex items-center justify-between">
          <div className="w-5/7 flex flex-col sm:flex-row gap-3">
            <input
              type="search"
              aria-label="Search jobs"
              placeholder="Search jobs"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="bg-white text-sm border border-neutral-300 flex-1 min-w-0 outline-none focus:border-green-900 p-2.5"
            />
            <select
              aria-label="Filter job type"
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="border border-neutral-300 bg-white p-2.5 text-sm sm:w-36"
            >
              <option value="">All job types</option>
              {["Full Time", "Part Time", "Intern", "Trainee", "Freelance"].map(
                (t) => (
                  <option key={t}>{t}</option>
                ),
              )}
            </select>
          </div>
          <button
            disabled={loading || !!error}
            onClick={() => setModal({ mode: "create" })}
            className="bg-green-900 hover:bg-green-800 text-white px-4 py-2 flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Plus size={18} /> Create Job
          </button>
        </div>
        {loading ? (
          <div role="status" aria-label="Loading jobs" className="space-y-3">
            {[0, 1].map((i) => (
              <div key={i} className="animation--container h-48 w-full">
                <div className="animation--mask animation--loading__effect" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div
            role="alert"
            className="border border-red-200 bg-red-50 p-4 text-sm text-red-800 space-y-3"
          >
            <p>{error}</p>
            <button onClick={retry} className="underline cursor-pointer">
              Try again
            </button>
          </div>
        ) : filtered.length ? (
          <div className="flex flex-col gap-3">
            {filtered.map((job) => (
              <Job
                key={job._id}
                job={job}
                update={(job) => setModal({ mode: "edit", job })}
                deleteJob={(job) => setModal({ mode: "delete", job })}
              />
            ))}
          </div>
        ) : (
          <Empty
            head={jobs?.length ? "No Matching Jobs" : "No Job Openings Added"}
            note={
              jobs?.length
                ? "No jobs match your search and filter."
                : "Create a job opening to publish it on the Careers page."
            }
          />
        )}
      </div>
      {modal &&
        createPortal(
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-100">
            <JobModal
              {...modal}
              saving={saving}
              mutate={mutate}
              close={() => setModal(null)}
            />
          </div>,
          document.body,
        )}
    </main>
  );
}
