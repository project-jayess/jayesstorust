import { renderScene } from "jayess:canvas";
import { DatePicker } from "@jayess/gui/calendar";
import { clickOption } from "./input.js";

export function checkModes() {
  const state = { monthStart: "", monthEnd: "", yearStart: "", yearEnd: "", weekStart: "", weekEnd: "" };
  const surface = renderScene(<scene w="860" h="245">
    <DatePicker id="month" mode="month" initialMonth="2024-02-01"
      onChange={(period = { start: "", end: "" }) => { state.monthStart = period.start; state.monthEnd = period.end; }}/>
    <DatePicker id="year" mode="year" initialMonth="2024-02-01" x={288}
      onChange={(period = { start: "", end: "" }) => { state.yearStart = period.start; state.yearEnd = period.end; }}/>
    <DatePicker id="week" mode="week" initialMonth="2025-01-01" locale={{ weekStart: 7 }} x={576}
      onChange={(period = { start: "", end: "" }) => { state.weekStart = period.start; state.weekEnd = period.end; }}/>
  </scene>);
  clickOption(surface, { id: "month--calendar--cell-1" });
  if (state.monthStart !== "2024-02-01" || state.monthEnd !== "2024-02-29") { throw "bad month period"; }
  clickOption(surface, { id: "year--calendar--cell-8" });
  if (state.yearStart !== "2024-01-01" || state.yearEnd !== "2024-12-31") { throw "bad year period"; }
  clickOption(surface, { id: "week--calendar--cell-3" });
  if (state.weekStart !== "2024-12-29" || state.weekEnd !== "2025-01-04") { throw "bad localized week period"; }
}
