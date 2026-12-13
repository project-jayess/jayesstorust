import { map } from "jayess:array";
import { calendarCaption, calendarId } from "./calendar-redraw.js";
import { weekdayLabel } from "./calendar-locale.js";

export function CalendarHeadings({ control }) {
  const context = control;
  const { boardId, geometry, locale, state, visuals } = control;
  const columns = geometry.columns === 2 ? [0, 1] : [0];
  const columnWidth = geometry.columnWidth;
  const width = columnWidth / 7;
  const headings = map(columns, (column) => {
    const x = column * columnWidth;
    const caption = calendarCaption({ control: context, column });
    const weekdays = map([0, 1, 2, 3, 4, 5, 6], (day) =>
      <text id={calendarId(boardId, "weekday", column * 7 + day)} x={day * width} y={20} w={width} h={20}
        text={weekdayLabel(locale, day)}
        pointer-events="none" text-align-x="center" text-align-y="middle"
        font-family={visuals.fontFamily} font-size={visuals.fontSize} font-color={visuals.textColor}/>);
    return <group x={x} w={columnWidth} h={40}>
      <text id={calendarId(boardId, "caption", column)} w={columnWidth} h={20} text={caption}
        pointer-events="none" text-align-x="center" text-align-y="middle"
        font-family={visuals.fontFamily} font-size={visuals.fontSize} font-color={visuals.textColor}/>
      {weekdays}
    </group>;
  });
  return <group id={calendarId(boardId, "headings")} y={geometry.top} w={geometry.width} h={40}
    visible={state.view === "days"}>{headings}</group>;
}
