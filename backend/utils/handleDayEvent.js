import { checkEventAvailability } from "../services/availabilityService.js";

// Kept as a small adapter so existing imports remain compatible during migration.
const handleDayEvent = async (
  date,
  stage,
  start_time,
  end_time,
) => {
  const result = await checkEventAvailability({
    date,
    stage,
    start_time,
    end_time,
  });
  if (!result.available) return { message: result.message };
  return result.stats;
};

export default handleDayEvent;
