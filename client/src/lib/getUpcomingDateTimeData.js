export const getUpcomingDateTimeData = (dateTimeData = {}) => {
  const toDateKey = (date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
      date.getDate()
    ).padStart(2, "0")}`;

  const entries = Object.entries(dateTimeData);
  if (!entries.length) return {};

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return entries.reduce((acc, [_, shows], index) => {
    const date = new Date(today);
    date.setDate(today.getDate() + index);
    const nextDateKey = toDateKey(date);
    acc[nextDateKey] = shows;
    return acc;
  }, {});
};
