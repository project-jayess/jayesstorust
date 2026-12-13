import { get, length, mutable, pop, push } from "jayess:array";

function labels({ values }, count) {
  const result = mutable([""]);
  pop(result);
  for (const label of values) { push(result, label ?? ""); }
  if (length(result) !== count) { throw "Calendar locale needs seven weekdays and twelve months"; }
  return result;
}

export function calendarLocale({
  weekStart = 1,
  weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
}) {
  if (!(weekStart >= 1 && weekStart <= 7) || weekStart % 1 !== 0) { throw "Calendar weekStart must be 1 through 7"; }
  return { weekStart, weekdays: labels({ values: weekdays }, 7), months: labels({ values: months }, 12) };
}

export function weekdayLabel({ weekStart, weekdays }, offset) {
  return get(weekdays, (weekStart - 1 + offset) % 7) ?? "";
}

export function monthLabel({ months }, month) {
  return get(months, month - 1) ?? "";
}
