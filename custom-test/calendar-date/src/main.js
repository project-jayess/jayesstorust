import { calendarDate, parseCalendarDate, parseIso, shiftCalendarDate } from "jayess:date";
import { print } from "jayess:console";

function main() {
  const leap = parseCalendarDate("2024-02-29");
  if (leap === null || leap.year !== 2024 || leap.month !== 2 || leap.day !== 29 || leap.weekday !== 4) {
    throw "leap-day fields did not match the calendar";
  }
  if (parseCalendarDate("2023-02-29") !== null || parseCalendarDate("2024-2-29") !== null) {
    throw "invalid dates passed strict date-only parsing";
  }
  if (shiftCalendarDate(leap.iso, { years: -1, days: 1 }).iso !== "2023-03-01") {
    throw "year and day shifts were not applied in order";
  }
  if (shiftCalendarDate("2024-01-31", { months: 1 }).iso !== leap.iso) { throw "month-end did not clamp"; }
  if (shiftCalendarDate("2024-12-30", { days: 7 }).iso !== "2025-01-06") { throw "week crossed the year incorrectly"; }
  const instant = parseIso("2024-03-01T01:15:00.000Z");
  if (instant === null || calendarDate(instant, "America/New_York").iso !== leap.iso
      || calendarDate(instant, "UTC").iso !== "2024-03-01") {
    throw "the local date did not follow the selected time zone";
  }
  print("Date-only parsing, calendar shifts, and zoned dates passed.");
  return 42;
}
