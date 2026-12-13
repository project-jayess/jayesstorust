import { setAttribute } from "jayess:canvas";
import { calendarPeriod, tryShiftCalendarDate } from "jayess:date";
import { dayOrder } from "./calendar-period.js";
import { redrawCalendar } from "./calendar-redraw.js";
import { dismissCalendar } from "./calendar-selection.js";

export function openCalendar(surface, { control }) {
  if (!control.state.open) {
    control.state.open = setAttribute(surface, control.boardId, "visible", "true");
  }
}

export function pickView(surface, { control }, view) {
  control.state.view = view;
  control.state.navigating = true;
  redrawCalendar(surface, { control });
}

export function turnPage(surface, { control }, direction) {
  const { state } = control;
  const delta = state.view === "days" ? { months: direction, years: 0 }
    : { months: 0, years: state.view === "years" ? direction * 12 : direction };
  const target = tryShiftCalendarDate(state.month, delta);
  if (target === null) { return; }
  state.month = target.iso;
  state.cursor = target.iso;
  state.navigating = true;
  redrawCalendar(surface, { control });
}

export function keyCalendar(surface, { control, key }) {
  const { state, popover, geometry, locale } = control;
  if (key === "escape") { dismissCalendar(surface, { control }); return; }
  if (key !== "left" && key !== "right" && key !== "up" && key !== "down" && key !== "pageup" && key !== "pagedown") { return; }
  if (popover && !state.navigating && (key === "left" || key === "right")) { return; }
  if (popover && !state.open) { openCalendar(surface, { control }); }
  if (key === "pageup" || key === "pagedown") {
    turnPage(surface, { control }, key === "pageup" ? -1 : 1);
    return;
  }
  const days = state.view === "days";
  const row = days ? 7 : 3;
  const offset = key === "left" ? -1 : key === "right" ? 1 : key === "up" ? -row : row;
  const origin = calendarPeriod(state.cursor, days ? "date" : state.view === "months" ? "month" : "year", locale.weekStart);
  if (origin === null) { return; }
  const delta = { days: days ? offset : 0, months: state.view === "months" ? offset : 0, years: state.view === "years" ? offset : 0 };
  const next = tryShiftCalendarDate(origin.start, delta);
  if (next === null) { return; }
  state.cursor = next.iso;
  state.navigating = true;
  const last = tryShiftCalendarDate(state.month, { months: geometry.columns - 1 });
  const limit = last === null ? "9999-12-31" : calendarPeriod(last.iso, "month", locale.weekStart)?.end ?? "";
  if (!days || dayOrder(next.iso) < dayOrder(state.month) || dayOrder(next.iso) > dayOrder(limit)) {
    state.month = calendarPeriod(next.iso, "month", locale.weekStart)?.start ?? state.month;
  }
  redrawCalendar(surface, { control });
}

