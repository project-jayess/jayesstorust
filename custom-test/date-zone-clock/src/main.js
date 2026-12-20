import { calendarPeriod, formatClock, parseIso, tryShiftCalendarDate } from "jayess:date";
import { print } from "jayess:console";

function main() {
  const spring = parseIso("2024-03-10T06:59:58.000Z");
  const leapDay = parseIso("2024-02-29T23:59:58.000Z");
  if (spring === null || leapDay === null) { return 1; }
  if (formatClock(spring, { timeZone: "America/New_York", offset: { seconds: 2 } }) !== "03:00:00") {
    return 2;
  }
  const shifted = formatClock(leapDay, {
    timeZone: "UTC", hourCycle: 12, showDate: true,
    offset: { years: -1, days: 1, hours: 2, minutes: -1, seconds: 2 },
  });
  if (shifted !== "2023-03-02 01:59:00 AM") { return 3; }
  const week = calendarPeriod("2025-01-01", "week", 1);
  if (week === null || week.start !== "2024-12-30" || week.end !== "2025-01-05") { return 4; }
  if (tryShiftCalendarDate("0000-01-01", { days: -1 }) !== null) { return 5; }
  try { formatClock(spring, { timeZone: "UTC", hourCycle: 8 }); return 6; } catch (error) {}
  print(42);
  return 42;
}
