import { map } from "jayess:array";
import { parseCalendarDate } from "jayess:date";
import { calendarTiles } from "./calendar-grid.js";
import { CalendarHeadings } from "./calendar-headings.js";
import { monthLabel } from "./calendar-locale.js";
import { pickView, turnPage } from "./calendar-navigation.js";
import { calendarId, headerYear } from "./calendar-redraw.js";
import { activateTile } from "./calendar-selection.js";

function CalendarButton({ id, owner, x, width, height, label, visuals, disabled = false, visible = true, command, control }) {
  const context = control;
  return <rectangle id={id} x={x} w={width} h={height} visible={visible}
    corners={visuals.cornerRadius} fill={visuals.headerFill} font-color={visuals.textColor}
    font-family={visuals.fontFamily} font-size={visuals.fontSize} focus-owner={owner}
    pointer-events="bounding-box" disabled={disabled} text-align-x="center" text-align-y="middle"
    onClick={(event, surface) => {
      if (command === "previous" || command === "next") {
        turnPage(surface, { control: context }, command === "previous" ? -1 : 1);
      } else {
        pickView(surface, { control: context }, command);
      }
    }}>{label}</rectangle>;
}

export function CalendarPanel({ control }) {
  const context = control;
  const { id, boardId, locale, mode, geometry, state, visuals, disabled } = control;
  const { width, height, top } = geometry;
  const month = parseCalendarDate(state.month)?.month ?? 1;
  const center = (width - 64) / 2;
  const rows = map(calendarTiles({ control }), (tile) => {
    const index = tile.index;
    return <rectangle id={calendarId(boardId, "cell", index)}
      x={tile.x} y={tile.y} w={tile.w} h={tile.h} visible={tile.iso !== ""}
      fill={tile.fill} font-color={tile.text} outline={tile.stroke} focus-owner={id}
      outline-thickness="1" font-family={visuals.fontFamily} font-size={visuals.fontSize}
      text-align-x="center" text-align-y="middle" disabled={tile.disabled} pointer-events="bounding-box"
      onClick={(event, surface) => { activateTile(surface, { control: context, index }); }}>{tile.label}</rectangle>;
  });
  return <group w={width} h={height}>
    <CalendarButton id={calendarId(boardId, "prev")} owner={id} x={0} width={32} height={top}
      label="‹" visuals={visuals} disabled={disabled} command="previous" control={control}/>
    <CalendarButton id={calendarId(boardId, "month")} owner={id} x={32} width={center} height={top}
      label={monthLabel(locale, month)} visuals={visuals} disabled={disabled} visible={mode !== "year"}
      command="months" control={control}/>
    <CalendarButton id={calendarId(boardId, "year")} owner={id} x={mode === "year" ? 32 : 32 + center}
      width={mode === "year" ? width - 64 : center} height={top}
      label={headerYear({ state })} visuals={visuals} disabled={disabled} command="years" control={control}/>
    <CalendarButton id={calendarId(boardId, "next")} owner={id} x={width - 32} width={32} height={top}
      label="›" visuals={visuals} disabled={disabled} command="next" control={control}/>
    <CalendarHeadings control={control}/>
    {rows}
  </group>;
}
