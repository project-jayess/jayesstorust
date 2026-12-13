import * as canvas from "jayess:canvas";
import { get } from "jayess:object";
import { DatePicker } from "@jayess/gui/calendar";
import { clickOption } from "./input.js";

function fill(surface, { id }) {
  const element = canvas.findElement(surface, id);
  return element === null ? null : get(element.attributes, "fill");
}

export function checkRange() {
  const state = { start: "", end: "", count: 0 };
  const surface = canvas.renderScene(<scene w="440" h="252">
    <DatePicker id="range" mode="range" months={2} initialMonth="2024-02-01"
      min="2024-02-01" max="2024-03-31" disabledDates={["2024-03-04"]}
      locale={{ weekStart: 7, weekdays: ["Lu", "Ma", "Me", "Je", "Ve", "Sa", "Di"] }}
      style={{ rangeFill: "#b8dbf0", selectedFill: "#155575" }}
      w={440}
      onChange={(period = { start: "", end: "" }) => {
        state.start = period.start;
        state.end = period.end;
        state.count = state.count + 1;
      }}/>
  </scene>);
  const board = "range--calendar";
  if (canvas.textValue(surface, `${board}--weekday-0`) !== "Di") {
    throw "week start did not use the localized weekday labels";
  }
  clickOption(surface, { id: `${board}--cell-32` });
  clickOption(surface, { id: `${board}--cell-51` });
  if (state.count !== 0) { throw "range crossed a disabled date"; }
  clickOption(surface, { id: `${board}--cell-48` });
  if (state.start !== "2024-02-29" || state.end !== "2024-03-02" || state.count !== 1) {
    throw "range lost its leap-day anchor across months";
  }
  if (fill(surface, { id: `${board}--cell-32` }) !== "#155575"
      || fill(surface, { id: `${board}--cell-47` }) !== "#b8dbf0") {
    throw "range endpoints and interior did not use the supplied theme";
  }
  clickOption(surface, { id: `${board}--month-0` });
  if (canvas.textValue(surface, `${board}--cell-1`) !== "Feb") { throw "month chooser did not show"; }
  clickOption(surface, { id: `${board}--cell-1` });
  if (canvas.textValue(surface, `${board}--cell-32`) !== "29") { throw "month choice did not return to its grid"; }
}
