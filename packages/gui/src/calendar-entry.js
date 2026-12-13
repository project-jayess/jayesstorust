import { setAttribute } from "jayess:canvas";
import { editClipboard } from "./clipboard.js";
import { keyCalendar, openCalendar } from "./calendar-navigation.js";
import { dismissCalendar, submitDate } from "./calendar-selection.js";
import { periodText } from "./calendar-period.js";

function dateFormat(mode = "date") {
  if (mode === "range") { return "YYYY-MM-DD / YYYY-MM-DD"; }
  if (mode === "month") { return "YYYY-MM"; }
  if (mode === "year") { return "YYYY"; }
  return "YYYY-MM-DD";
}

export function CalendarEntry({ control, height }) {
  const context = control;
  const { id, state, visuals, mode, disabled, geometry } = control;
  const value = periodText({ start: state.start, end: state.end }, mode);
  return <rectangle id={id} w={geometry.width} h={height} corners={visuals.cornerRadius}
    fill={visuals.fill} outline={visuals.outline} font-color={visuals.textColor}
    text-align-x="left" text-align-y="middle" padding={visuals.padding}
    font-size={visuals.fontSize} font-family={visuals.fontFamily} disabled={disabled}
    text={value} placeholder={dateFormat(mode)} text-input={true} text-single-line={true}
    overflow-x="auto" overflow-y="hidden"
    onClick={(event, surface) => { openCalendar(surface, { control: context }); }}
    onChange={(event, surface) => {
      state.navigating = false;
      setAttribute(surface, id, "outline", visuals.focusOutline);
    }}
    onClipboard={(event, surface) => {
      if (editClipboard(event, surface)) { state.navigating = false; }
    }}
    onSubmit={(event, surface) => { submitDate(surface, { control: context }); }}
    onKeyDown={(event, surface) => { keyCalendar(surface, { control: context, key: event.key }); }}
    onFocus={(event, surface) => { setAttribute(surface, id, "outline", visuals.focusOutline); }}
    onBlur={(event, surface) => {
      dismissCalendar(surface, { control: context });
      setAttribute(surface, id, "outline", visuals.outline);
    }}/>;
}
