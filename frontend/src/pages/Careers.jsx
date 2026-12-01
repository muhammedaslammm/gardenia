import useJobs from "../hooks/useJobs.js";

export default function Careers() {
  const { jobs, error, retry, loading } = useJobs();

  return (
    <section className="bg-[#fefefe] px-4 pt-18 sm:pt-[5.5rem] lg:pt-[6rem] pb-10 md:pb-14 font--inter-tight min-h-dvh">
      <div className="max-w-5xl mx-auto flex flex-col gap-6 md:gap-8">
        <header className="space-y-3 text-center">
          <h1 className="font--dm-serif-display text-2xl md:text-3xl text-green-950">
            Careers at Gardenia
          </h1>
          <p className="font--marriweather text-base md:text-[1.1rem] text-neutral-700 leading-relaxed">
            Explore career opportunities at Gardenia Convention Center.
          </p>
        </header>

        {loading ? (
          <div
            className="space-y-4"
            role="status"
            aria-label="Loading job openings"
          >
            {Array.from({ length: 2 }).map((_, i) => (
              <div
                className="animation--container w-full h-48 rounded-xl"
                key={i}
              >
                <div className="animation--mask animation--loading__effect" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div
            role="alert"
            className="border border-neutral-200 p-5 text-center space-y-2"
          >
            <p>Unable to load job openings.</p>
            <button className="text-green-900 underline" onClick={retry}>
              Try again
            </button>
          </div>
        ) : jobs.length === 0 ? (
          <div className="bg-white border border-neutral-200 rounded-xl p-5 md:p-8 shadow-sm text-center space-y-2">
            <h2 className="font--dm-serif-display text-xl md:text-2xl text-green-950">
              No Current Job Openings
            </h2>
            <p className="font--marriweather text-base md:text-[1.1rem] text-neutral-700 leading-relaxed max-w-xl mx-auto">
              We do not have any vacancies at the moment. Please check back for
              future career opportunities.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {jobs.map((job) => (
              <article
                key={job._id}
                className="min-w-0 bg-white border border-neutral-200 rounded-xl p-5 md:p-8 shadow-sm flex flex-col gap-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                  <h2 className="min-w-0 font--dm-serif-display text-xl md:text-2xl text-green-950 break-words">
                    {job.title}
                  </h2>
                  <span className="shrink-0 rounded-md bg-green-50 text-green-900 px-3 py-1 text-sm font-medium">
                    Actively Hiring
                  </span>
                </div>
                <p className="font--marriweather text-base md:text-[1.1rem] text-neutral-700 leading-relaxed whitespace-pre-wrap break-words">
                  {job.description}
                </p>
                <div className="border-t border-neutral-200 pt-4 grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-3 md:gap-6">
                  <div className="min-w-0 space-y-1">
                    <p className="text-sm text-neutral-500">Job Type</p>
                    <p className="font-medium text-green-950 break-words">
                      {job.job_type}
                    </p>
                  </div>
                  <div className="min-w-0 space-y-1">
                    <p className="text-sm text-neutral-500">
                      Contact for enquiries
                    </p>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-green-950">
                      {job.enquiry_email && (
                        <a
                          className="min-w-0 [overflow-wrap:anywhere] hover:underline"
                          href={`mailto:${job.enquiry_email}`}
                        >
                          {job.enquiry_email}
                        </a>
                      )}
                      {job.enquiry_phone && (
                        <a
                          className="min-w-0 break-words hover:underline"
                          href={`tel:${job.enquiry_phone}`}
                        >
                          {job.enquiry_phone}
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
