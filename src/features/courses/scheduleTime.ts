export const minutesPerHour = 60;
export const scheduleStart = 6 * minutesPerHour;
export const scheduleEnd = 22 * minutesPerHour;

export function isClockTime(time: string) {
  return /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time);
}

export function timeToMinutes(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * minutesPerHour + minutes;
}

export function formatTime(minutes: number) {
  const hours = Math.floor(minutes / minutesPerHour).toString().padStart(2, "0");
  const remainder = (minutes % minutesPerHour).toString().padStart(2, "0");
  return `${hours}:${remainder}`;
}

export const halfHourStarts = Array.from({ length: (scheduleEnd - scheduleStart) / 30 }, (_, index) =>
  formatTime(scheduleStart + index * 30),
);

export const halfHourEnds = [...halfHourStarts.slice(1), formatTime(scheduleEnd)];
