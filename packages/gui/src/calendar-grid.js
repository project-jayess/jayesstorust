import { mutable, pop, push } from "jayess:array";
import { calendarPeriod, parseCalendarDate, tryShiftCalendarDate } from "jayess:date";
import { floor } from "jayess:math";
import { padStart } from "jayess:string";
import { monthLabel } from "./calendar-locale.js";
import { allowed, dayOrder, overlaps } from "./calendar-period.js";

export function yearPage(year = 0) {
  return year - year % 12;
}

function atDay({ state, locale }, column, index) {
  const month = tryShiftCalendarDate(state.month, { months: column });
  if (month === null) { return null; }
  const lead = (month.weekday - locale.weekStart + 7) % 7;
  if (index < lead) { return null; }
  const date = tryShiftCalendarDate(month.iso, { days: index - lead });
  return date !== null && date.month === month.month ? date : null;
}

function atChoice({ state }, index) {
  const current = parseCalendarDate(state.month);
  if (current === null || index >= 12) { return null; }
  if (state.view === "months") {
    return tryShiftCalendarDate(`${padStart(`${current.year}`, 4, "0")}-01-01`, { months: index });
  }
  const year = yearPage(current.year) + index;
  return parseCalendarDate(`${padStart(`${year}`, 4, "0")}-01-01`);
}

function attributes({ control, date, days }) {
  const { state, mode, locale, bounds, visuals, today } = control;
  const none = { iso: "", label: "", disabled: true, fill: visuals.cellFill, text: visuals.textColor, stroke: visuals.cellOutline };
  if (date === null) { return none; }
  const unit = days ? (mode === "range" ? "date" : mode) : state.view === "months" ? "month" : "year";
  const period = calendarPeriod(date.iso, unit, locale.weekStart);
  if (period === null) { return none; }
  const navigation = !days && unit !== mode;
  const disabled = control.disabled || (navigation ? !overlaps({ period, bounds }) : !allowed({ period, bounds }));
  const position = dayOrder(date.iso);
  const start = dayOrder(state.start);
  const end = dayOrder(state.end);
  const pending = days && date.iso === state.pending;
  const endpoint = !disabled && (pending || position === start || position === end);
  const inside = !disabled && position > start && position < end;
  const isToday = days && date.iso === today;
  const cursor = days ? state.cursor : calendarPeriod(state.cursor, unit, locale.weekStart)?.start ?? "";
  const label = days ? `${date.day}` : unit === "month" ? monthLabel(locale, date.month) : `${date.year}`;
  return { iso: date.iso, label, disabled,
    fill: disabled ? visuals.unavailableFill : endpoint ? visuals.selectedFill : inside ? visuals.rangeFill
      : isToday ? visuals.todayFill : visuals.cellFill,
    text: disabled ? visuals.unavailableText : endpoint ? visuals.selectedText : isToday ? visuals.todayText : visuals.textColor,
    stroke: cursor === date.iso ? visuals.focusOutline : visuals.cellOutline,
  };
}

export function calendarTile({ control, index }) {
  const { state, geometry } = control;
  const days = state.view === "days";
  const column = floor(index / 42);
  const offset = index % 42;
  const date = days ? atDay(control, column, offset) : atChoice(control, index);
  const item = attributes({ control, date, days });
  const w = days ? geometry.columnWidth / 7 : geometry.width / 3;
  const h = days ? geometry.rowHeight : (geometry.height - geometry.top) / 4;
  const x = days ? column * geometry.columnWidth + offset % 7 * w : index % 3 * w;
  const y = days ? geometry.daysY + floor(offset / 7) * h : geometry.top + floor(index / 3) * h;
  return { ...item, index, x, y, w, h };
}

export function calendarTiles({ control }) {
  const result = mutable([calendarTile({ control, index: 0 })]);
  pop(result);
  for (var index = 0; index < control.geometry.columns * 42; index = index + 1) {
    push(result, calendarTile({ control, index }));
  }
  return result;
}
