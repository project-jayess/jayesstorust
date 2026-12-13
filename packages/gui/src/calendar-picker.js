import { setAttribute } from "jayess:canvas";
import { calendarDate, calendarPeriod, now } from "jayess:date";
import { isFinite } from "jayess:number";
import { CalendarEntry } from "./calendar-entry.js";
import { calendarLocale } from "./calendar-locale.js";
import { keyCalendar } from "./calendar-navigation.js";
import { CalendarPanel } from "./calendar-panel.js";
import { allowed, dateBounds, dayOrder, orderedRange } from "./calendar-period.js";
import { activateCursor } from "./calendar-selection.js";
import { calendarStyle } from "./calendar-style.js";
import { controlStyle } from "./control-style.js";

function initialPeriod({ value, mode, bounds, weekStart }) {
  const { start = "", end = "" } = value;
  if (start === "" && end === "") { return { start: "", end: "" }; }
  const period = mode === "range" ? orderedRange(start, end) : calendarPeriod(start, mode, weekStart);
  if (period === null || !allowed({ period, bounds })) { throw "DatePicker value is outside its selectable dates"; }
  return period;
}

export function DatePicker({
  id = "", mode = "date", presentation = "inline", months = 2, initialMonth = "",
  value = { start: "", end: "" }, min = "0000-01-01", max = "9999-12-31", disabledDates = [],
  onChange = (period = { start: "", end: "" }) => null, disabled = false,
  x = 0, y = 0, w = 0, h = 34, rowHeight = 25, timeZone = "",
  locale = {}, theme = {}, style = {},
}) {
  if (mode !== "date" && mode !== "range" && mode !== "week" && mode !== "month" && mode !== "year") {
    throw "Unknown DatePicker mode";
  }
  if (presentation !== "inline" && presentation !== "popover") { throw "Unknown DatePicker presentation"; }
  if (months !== 1 && months !== 2) { throw "Calendar range views require one or two months"; }
  const columns = mode === "range" ? months : 1;
  const width = w === 0 ? columns * 280 : w;
  if (!isFinite(width) || width <= 64 || !isFinite(rowHeight) || rowHeight <= 0 || !isFinite(h) || h <= 0) {
    throw "Invalid DatePicker dimensions";
  }
  const geometry = { width, columns, columnWidth: width / columns, top: 32, daysY: 72,
    rowHeight, height: 72 + 6 * rowHeight };
  const bounds = dateBounds({ min, max, disabledDates });
  const labels = calendarLocale(locale);
  const visuals = calendarStyle(controlStyle({ theme, style }));
  const today = calendarDate(now(), timeZone).iso;
  const currently = dayOrder(today) < bounds.lower ? min : dayOrder(today) > bounds.upper ? max : today;
  const committed = initialPeriod({ value, mode, bounds, weekStart: labels.weekStart });
  const initial = initialMonth !== "" ? initialMonth : committed.start !== "" ? committed.start : currently;
  const month = calendarPeriod(initial, "month", labels.weekStart);
  if (month === null) { throw "DatePicker initialMonth must be an ISO date"; }
  const popover = presentation === "popover";
  const state = { start: committed.start, end: committed.end, pending: "", month: month.start, cursor: initial,
    view: mode === "month" ? "months" : mode === "year" ? "years" : "days", open: !popover, navigating: false };
  const boardId = `${id}--calendar`;
  const control = { id, mode, boardId, popover, geometry, bounds, locale: labels, state,
    visuals, today, disabled, change: onChange };
  const panel = <CalendarPanel control={control}/>;
  if (popover) {
    return <group x={x} y={y} w={width} h={h}>
      <CalendarEntry control={control} height={h}/>
      <group id={boardId} position="fixed" anchor={id} visible={false} w={width} h={geometry.height}>
        <rectangle w={width} h={geometry.height} fill={visuals.fill} focus-owner={id}/>
        {panel}
      </group>
    </group>;
  }
  return <group x={x} y={y} w={width} h={geometry.height}>
    <rectangle id={id} w={width} h={geometry.height} fill={visuals.fill} outline={visuals.outline}
      focusable={true} disabled={disabled}
      onKeyDown={(event, surface) => { keyCalendar(surface, { control, key: event.key }); }}
      onClick={(event, surface) => { if (event.button === null) { activateCursor(surface, { control }); } }}
      onFocus={(event, surface) => { setAttribute(surface, id, "outline", visuals.focusOutline); }}
      onBlur={(event, surface) => { setAttribute(surface, id, "outline", visuals.outline); }}/>
    {panel}
  </group>;
}
