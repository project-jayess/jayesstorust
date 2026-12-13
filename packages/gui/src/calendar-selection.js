import { replaceTextValue, setAttribute, textValue } from "jayess:canvas";
import { calendarPeriod } from "jayess:date";
import { calendarTile, calendarTiles } from "./calendar-grid.js";
import { allowed, orderedRange, periodText, typedPeriod } from "./calendar-period.js";
import { redrawCalendar } from "./calendar-redraw.js";

function fieldText(surface, { id }, text) {
  if (textValue(surface, id) !== text && !replaceTextValue(surface, id, text)) {
    setAttribute(surface, id, "text", text);
  }
}

export function dismissCalendar(surface, { control }) {
  const { id, state, popover, boardId, mode } = control;
  state.pending = "";
  state.navigating = false;
  if (popover) {
    state.open = false;
    setAttribute(surface, boardId, "visible", "false");
    fieldText(surface, { id }, periodText({ start: state.start, end: state.end }, mode));
  } else {
    redrawCalendar(surface, { control });
  }
}

function commit(surface, { control, period }) {
  const { state, change, locale } = control;
  if (period === null || !allowed({ period, bounds: control.bounds })) { return false; }
  const changed = period.start !== state.start || period.end !== state.end;
  state.start = period.start;
  state.end = period.end;
  state.cursor = period.start;
  state.month = calendarPeriod(period.start, "month", locale.weekStart)?.start ?? state.month;
  dismissCalendar(surface, { control });
  if (control.popover) { redrawCalendar(surface, { control }); }
  if (changed) { change(period); }
  return true;
}

export function activateDate(surface, { control, iso }) {
  const { mode, state, bounds, locale } = control;
  if (mode !== "range") {
    commit(surface, { control, period: calendarPeriod(iso, mode, locale.weekStart) });
    return;
  }
  if (state.pending === "") {
    const start = orderedRange(iso, iso);
    if (start !== null && allowed({ period: start, bounds })) {
      state.pending = iso;
      state.cursor = iso;
      state.navigating = true;
      redrawCalendar(surface, { control });
    }
  } else {
    commit(surface, { control, period: orderedRange(state.pending, iso) });
  }
}

export function activateTile(surface, { control, index }) {
  const { mode, state } = control;
  const tile = calendarTile({ control, index });
  if (tile.disabled || tile.iso === "") { return; }
  state.cursor = tile.iso;
  if (state.view === "years" && mode !== "year") {
    state.month = tile.iso;
    state.view = "months";
  } else if (state.view === "months" && mode !== "month") {
    state.month = tile.iso;
    state.view = "days";
  } else {
    activateDate(surface, { control, iso: tile.iso });
    return;
  }
  state.navigating = true;
  redrawCalendar(surface, { control });
}

export function submitDate(surface, { control }) {
  const { id, state, mode, locale, visuals } = control;
  if (state.open && state.navigating) {
    activateCursor(surface, { control });
    return;
  }
  const period = typedPeriod(textValue(surface, id) ?? "", { mode, weekStart: locale.weekStart });
  if (!commit(surface, { control, period })) {
    setAttribute(surface, id, "outline", visuals.unavailableText);
  }
}

export function activateCursor(surface, { control }) {
  if (control.state.view === "days") {
    activateDate(surface, { control, iso: control.state.cursor });
    return;
  }
  const unit = control.state.view === "months" ? "month" : "year";
  const target = calendarPeriod(control.state.cursor, unit, control.locale.weekStart)?.start ?? "";
  for (const tile of calendarTiles({ control })) {
    if (tile.iso === target) { activateTile(surface, { control, index: tile.index }); return; }
  }
}
