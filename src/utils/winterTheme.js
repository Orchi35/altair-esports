import { systemClock } from "./clock.js";

const calendar = new Intl.DateTimeFormat("en-GB", {
  timeZone:"Europe/Istanbul", month:"2-digit", day:"2-digit",
});

export function isWinterTheme(date = systemClock.now()) {
  const [day, month] = calendar.format(date).split("/").map(Number);
  return month === 12 || (month === 1 && day <= 7);
}
