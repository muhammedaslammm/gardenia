import { useState } from "react";
import { Plus } from "phosphor-react";
import StaffCard from "./StaffCard";
import Empty from "./Empty";

const StaffBody = ({ users, open, refetch, loading, error }) => {
  const [query, setQuery] = useState("");
  const term = query.trim().toLowerCase();
  const filteredUsers = (users ?? []).filter((user) =>
    [user.username, user.email].some((value) =>
      (value ?? "").toLowerCase().includes(term),
    ),
  );

  return (
    <section className="w-full min-w-0 space-y-4 font--inter-tight">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <input
          type="search"
          aria-label="Search staff accounts"
          className="bg-white text-sm border border-neutral-300 w-full sm:max-w-md min-w-0 outline-none focus:border-green-900 p-2.5"
          placeholder="Search by name or email"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button
          type="button"
          className="flex items-center gap-2 bg-green-900 hover:bg-green-800 text-white px-4 py-2.5 text-sm font-medium cursor-pointer"
          onClick={() => open(true)}
        >
          <Plus size={18} /> Add New Staff
        </button>
      </div>

      {error ? (
        <div
          role="alert"
          className="border border-red-200 bg-red-50 p-4 text-sm text-red-800 space-y-2"
        >
          <p>{error}</p>
          <button className="underline cursor-pointer" onClick={refetch}>
            Try again
          </button>
        </div>
      ) : loading ? (
        <div
          role="status"
          aria-label="Loading users"
          className="border border-neutral-300 bg-white p-4 space-y-3"
        >
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="animation--container h-10 w-full">
              <div className="animation--mask animation--loading__effect" />
            </div>
          ))}
        </div>
      ) : !users?.length ? (
        <Empty
          head="No Users Found"
          note="Add a new staff member to manage their account here."
        />
      ) : !filteredUsers.length ? (
        <Empty
          head="No Matching Users"
          note="Try a different name or email address."
        />
      ) : (
        <div className="overflow-x-auto border border-neutral-300 bg-white">
          <table className="w-full min-w-[760px] text-sm text-left">
            <thead className="bg-neutral-100 border-b border-neutral-300 text-neutral-600">
              <tr>
                {[
                  "User",
                  "Email",
                  "Role",
                  "Created Date",
                  "Status",
                  "Actions",
                ].map((item) => (
                  <th
                    key={item}
                    scope="col"
                    className="px-4 py-3 font-medium whitespace-nowrap "
                  >
                    {item}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {filteredUsers.map((user) => (
                <StaffCard key={user._id} user={user} refetch={refetch} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
export default StaffBody;
