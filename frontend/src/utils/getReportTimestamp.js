export const getReportTimestamp = () => {
  const now = new Date();

  const pad = (value) => String(value).padStart(2, "0");

  const date = pad(now.getDate());
  const month = pad(now.getMonth() + 1);
  const year = now.getFullYear();
  const hours = pad(now.getHours());
  const minutes = pad(now.getMinutes());
  const seconds = pad(now.getSeconds());

  return `${date}-${month}-${year}-${hours}-${minutes}-${seconds}`;
};
