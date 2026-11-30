import dayjs from "dayjs";

const Filter = ({ selectedDate, setselectedDate }) => {
  let months = dayjs.months();
  let currentYear = selectedDate.year();
  let years = Array.from({ length: 10 }, (_, i) => currentYear - 5 + i);

  return (
    <div className="flex gap-2">
      <select
        aria-label="Month" value={selectedDate.month()}
        onChange={(e) =>
          setselectedDate((p) => p.month(Number(e.target.value)))
        }
        className="p-2.5 text-sm bg-white outline-none border border-neutral-300 focus:border-green-900 cursor-pointer"
      >
        {months.map((m, i) => (
          <option value={i} key={m}>
            {m}
          </option>
        ))}
      </select>
      <select
        aria-label="Year" value={selectedDate.year()}
        className="p-2.5 text-sm bg-white outline-none border border-neutral-300 focus:border-green-900 cursor-pointer"
        onChange={(e) => setselectedDate((p) => p.year(Number(e.target.value)))}
      >
        {years.map((y) => (
          <option value={y} key={y}>
            {y}
          </option>
        ))}
      </select>
    </div>
  );
};

export default Filter;
