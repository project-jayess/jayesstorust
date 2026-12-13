import { mutable, pop, push, snapshot } from "jayess:array";
import { patchScene } from "jayess:canvas";
import { parseCalendarDate, tryShiftCalendarDate } from "jayess:date";
import { calendarTiles, yearPage } from "./calendar-grid.js";
import { monthLabel } from "./calendar-locale.js";

export function calendarId(boardId, part = "", index = 0) {
  return `${boardId}--${part}-${index}`;
}

export function calendarCaption({ control, column }) {
  const base = tryShiftCalendarDate(control.state.month, { months: column });
  return base === null ? "" : `${monthLabel(control.locale, base.month)} ${base.year}`;
}

export function headerYear({ state }) {
  const date = parseCalendarDate(state.month);
  if (date === null) { return ""; }
  if (state.view !== "years") { return `${date.year}`; }
  const first = yearPage(date.year);
  const last = first + 11 > 9999 ? 9999 : first + 11;
  return `${first}–${last}`;
}

export function redrawCalendar(surface, { control }) {
  const { boardId, geometry, state, locale } = control;
  const edits = mutable([{ id: "", name: "", value: "" }]);
  pop(edits);
  const dayView = state.view === "days" ? "true" : "false";
  push(edits, { id: calendarId(boardId, "headings"), name: "visible", value: dayView });
  const month = parseCalendarDate(state.month)?.month ?? 1;
  push(edits, { id: calendarId(boardId, "month"), name: "text", value: monthLabel(locale, month) });
  push(edits, { id: calendarId(boardId, "year"), name: "text", value: headerYear({ state }) });
  for (var column = 0; column < geometry.columns; column = column + 1) {
    push(edits, { id: calendarId(boardId, "caption", column), name: "text", value: calendarCaption({ control, column }) });
  }
  for (const tile of calendarTiles({ control })) {
    const id = calendarId(boardId, "cell", tile.index);
    push(edits, { id, name: "visible", value: tile.iso === "" ? "false" : "true" });
    if (tile.iso === "") { continue; }
    push(edits, { id, name: "text", value: tile.label });
    push(edits, { id, name: "x", value: `${tile.x}` });
    push(edits, { id, name: "y", value: `${tile.y}` });
    push(edits, { id, name: "w", value: `${tile.w}` });
    push(edits, { id, name: "h", value: `${tile.h}` });
    push(edits, { id, name: "disabled", value: tile.disabled ? "true" : "false" });
    push(edits, { id, name: "fill", value: tile.fill });
    push(edits, { id, name: "font-color", value: tile.text });
    push(edits, { id, name: "outline", value: tile.stroke });
  }
  patchScene(surface, snapshot(edits));
}
