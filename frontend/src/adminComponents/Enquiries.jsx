import dayjs from "dayjs";
import useEnquiries from "../hooks/useEnquiries";
import { Spinner } from "phosphor-react";
import Empty from "./Empty";

const Enquiries = () => {
  const {
    query,
    setQuery,
    sort,
    setSort,
    sortedResult,
    handleRead,
    updateId,
    loading,
    error,
    retry,
  } = useEnquiries();
  return (
    <main className="flex flex-col gap-4 font--inter-tight">
      <h1>Client Enquiries</h1>
      <div className="w-full max-w-4xl flex flex-col gap-4">
        <div>
          <h1 className="text-xl font-semibold">Manage Client Enquiries</h1>
          <p className="text-sm text-neutral-600">
            View and manage enquiries received from prospective clients.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="search"
            aria-label="Search enquiries"
            className="bg-white text-sm border border-neutral-300 flex-1 min-w-0 outline-none focus:border-green-900 p-2.5"
            placeholder="Search by name or phone number"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select
            aria-label="Filter enquiries"
            className="border border-neutral-300 bg-white cursor-pointer p-2.5 text-sm sm:w-36"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="all">All</option>
            <option value="read">Read</option>
            <option value="un-read">Unread</option>
          </select>
        </div>
        {loading ? (
          <div
            className="space-y-4"
            role="status"
            aria-label="Loading enquiries"
          >
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="animation--container h-[10rem] w-full">
                <div className="animation--mask animation--loading__effect" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div
            role="alert"
            className="border border-red-200 bg-red-50 rounded-md p-4 text-sm text-red-800 space-y-3"
          >
            <p>{error}</p>
            <button onClick={retry} className="underline cursor-pointer">
              Try again
            </button>
          </div>
        ) : sortedResult.length ? (
          <div className="flex flex-col gap-3">
            {sortedResult.map((enq) => (
              <article
                key={enq._id}
                className="bg-white border border-neutral-300 p-4 sm:p-5 space-y-4 text-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <h2 className="font-semibold text-base break-words min-w-0">
                    {enq.name}
                  </h2>
                  <span
                    className={`shrink-0 rounded px-2 py-1 text-xs font-medium ${enq.read ? "bg-neutral-100 text-neutral-600" : "bg-green-100 text-green-900"}`}
                  >
                    {enq.read ? "Read" : "Unread"}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <div className="text-neutral-500">Event date</div>
                    <div className="font-medium">
                      {enq.event_date
                        ? dayjs(enq.event_date).format("DD MMMM YYYY")
                        : "-"}
                    </div>
                  </div>
                  <div>
                    <div className="text-neutral-500">Venue</div>
                    <span className="capitalize font-medium">
                      {enq.stage?.replaceAll("_", " ") || "-"}
                    </span>
                  </div>
                  <div>
                    <div className="text-neutral-500">Event type</div>
                    <div className="font-medium">{enq.event || "-"}</div>
                  </div>
                  <div>
                    <div className="text-neutral-500">Contact number</div>
                    {enq.contact_number ? (
                      <a
                        className="text-green-900 hover:underline font-medium"
                        href={`tel:${enq.contact_number}`}
                      >
                        {enq.contact_number}
                      </a>
                    ) : (
                      "-"
                    )}
                  </div>
                  <div className="sm:col-span-2 min-w-0">
                    <div className="text-neutral-500">Email</div>
                    {enq.email ? (
                      <a
                        className="text-green-900 hover:underline break-all font-medium"
                        href={`mailto:${enq.email}`}
                      >
                        {enq.email}
                      </a>
                    ) : (
                      "Not provided"
                    )}
                  </div>
                </div>
                <div className="border-t border-neutral-200 pt-3 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-neutral-500">
                    Received: {dayjs(enq.createdAt).format("DD MMM YYYY")}
                  </span>
                  <button
                    type="button"
                    disabled={updateId !== null}
                    onClick={() => handleRead(enq._id, !enq.read)}
                    className="border border-neutral-300 rounded-md px-3 py-2 text-green-900 hover:bg-green-50 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed flex items-center gap-2"
                  >
                    {updateId === enq._id && (
                      <Spinner size={16} className="animate-spin" />
                    )}
                    {enq.read ? "Mark as unread" : "Mark as read"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <Empty
            head="No Enquiries Found"
            note={
              query.trim() || sort !== "all"
                ? "No enquiries match your search and filter."
                : "No client enquiries have been received yet."
            }
          />
        )}
      </div>
    </main>
  );
};
export default Enquiries;
