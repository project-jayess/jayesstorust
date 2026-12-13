import { mutable, pop, push } from "jayess:array";
import { calendarPeriod, parseCalendarDate } from "jayess:date";
import { slice, split, trim } from "jayess:string";

export function dayOrder(iso = "") {
  const day = parseCalendarDate(iso);
  return day === null ? -1 : day.year * 384 + day.month * 32 + day.day;
}

export function dateBounds({ min, max, disabledDates }) {
  const lower = dayOrder(min);
  const upper = dayOrder(max);
  if (lower < 0 || upper < lower) { throw "DatePicker requires ordered ISO date bounds"; }
  const disabled = mutable([0]);
  pop(disabled);
  for (const iso of disabledDates) {
    const day = dayOrder(iso ?? "");
    if (day < 0) { throw "DatePicker disabledDates must contain ISO dates"; }
    push(disabled, day);
  }
  return { lower, upper, disabled };
}

export function allowed({ period, bounds }) {
  const start = dayOrder(period.start);
  const end = dayOrder(period.end);
  if (start < bounds.lower || end < start || end > bounds.upper) { return false; }
  for (const blocked of bounds.disabled) {
    if (blocked >= start && blocked <= end) { return false; }
  }
  return true;
}

export function overlaps({ period, bounds }) {
  return dayOrder(period.start) <= bounds.upper && dayOrder(period.end) >= bounds.lower;
}

export function orderedRange(start = "", end = "") {
  const a = dayOrder(start);
  const b = dayOrder(end);
  if (a < 0 || b < 0) { return null; }
  return a <= b ? { start, end } : { start: end, end: start };
}

export function typedPeriod(text, { mode, weekStart }) {
  if (mode === "range") {
    var start = "";
    var end = "";
    var count = 0;
    for (const date of split(text, "/")) {
      if (count === 0) { start = trim(date); }
      if (count === 1) { end = trim(date); }
      count = count + 1;
    }
    return count === 2 ? orderedRange(start, end) : null;
  }
  const value = trim(text);
  const iso = mode === "month" ? `${value}-01` : mode === "year" ? `${value}-01-01` : value;
  return calendarPeriod(iso, mode, weekStart);
}

export function periodText({ start, end }, mode) {
  if (start === "") { return ""; }
  if (mode === "range") { return `${start} / ${end}`; }
  if (mode === "month") { return slice(start, 0, 7); }
  if (mode === "year") { return slice(start, 0, 4); }
  return start;
}
