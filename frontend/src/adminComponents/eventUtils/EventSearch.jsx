import { Spinner } from "phosphor-react";
import { useEffect, useRef, useState } from "react";
import { apiRequest } from "../../utils/api";
import { Link } from "react-router-dom";

const EventSearch = () => {
  let [results, setResults] = useState(null);
  let [query, setQuery] = useState("");
  let [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  let containerRef = useRef(null);

  useEffect(() => {
    let handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target))
        setResults(null);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    setErrorMessage("");
    setResults(null);
    if (!query.trim()) { setLoading(false); return; }
    const controller = new AbortController();
    let active = true;
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const result = await apiRequest(`/api/events/search?query=${encodeURIComponent(query.trim())}`, { signal: controller.signal });
        if (active) setResults(Array.isArray(result.events) ? result.events : []);
      } catch (error) {
        if (active && error.name !== "AbortError") setErrorMessage(error.message);
      } finally {
        if (active) setLoading(false);
      }
    }, 250);
    return () => { active = false; clearTimeout(timer); controller.abort(); };
  }, [query]);
  return (
    <div className="w-full sm:w-64 flex-1 min-w-[12rem] relative" ref={containerRef}>
      <input
        type="search" aria-label="Search events"
        className="w-full border border-neutral-300 bg-white outline-none p-2.5 text-sm focus:border-green-900"
        placeholder="Search events here"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {(results || loading || errorMessage) && (
        <div className="absolute left-0 right-0 max-h-[20rem] overflow-y-auto bg-white p-3 border border-neutral-300 z-300">
          {loading ? (
            <Spinner className="animate-spin" />
          ) : errorMessage ? (
            <div>{errorMessage}</div>
          ) : results?.length ? (
            results.map((event) => (
              <Link
                key={event._id}
                className="flex justify-between gap-2 text-sm p-2 border-b border-neutral-300 last:border-0 cursor-pointer hover:bg-neutral-100 transition-colors"
                to={`/admin/events/${event._id}`}
              >
                <div className="leading-[1.1rem]">
                  <div>
                    Event Name :{" "}
                    <span className="font-medium">{event.event_name}</span>
                  </div>
                  <div>
                    Event : <span className="font-medium">{event.event}</span>
                  </div>
                  <div>
                    Booker name :{" "}
                    <span className="font-medium">{event.booker_name}</span>
                  </div>
                </div>
                <div className="font-semibold">#{event.booking_number}</div>
              </Link>
            ))
          ) : (
            <div>No results found!</div>
          )}
        </div>
      )}
    </div>
  );
};

export default EventSearch;
