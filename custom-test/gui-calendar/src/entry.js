import * as canvas from "jayess:canvas";
import { DatePicker } from "@jayess/gui/calendar";
import { click, key, text } from "./input.js";

export function checkEntry() {
  const state = { value: "", count: 0 };
  const surface = canvas.renderScene(<scene w="320" h="320">
    <DatePicker id="day" presentation="popover" x={8} y={8} initialMonth="2024-02-01"
      min="2024-02-01" max="2024-03-01" disabledDates={["2024-02-29"]}
      onChange={(period = { start: "", end: "" }) => {
        state.value = period.start;
        state.count = state.count + 1;
      }}/>
  </scene>);
  click(surface, 18, 24);
  text(surface, "2024-02-31");
  key(surface, "enter");
  text(surface, "2024-02-29", true);
  key(surface, "enter");
  if (state.count !== 0) { throw "typed entry accepted an invalid or disabled date"; }
  text(surface, "2024-02-28", true);
  key(surface, "enter");
  const board = "day--calendar";
  if (state.value !== "2024-02-28" || canvas.elementBounds(surface, board) !== null) {
    throw "valid typed date did not commit and close its popover";
  }
  click(surface, 18, 24);
  key(surface, "down");
  key(surface, "enter");
  if (state.count !== 1) { throw "keyboard accepted an out-of-bounds date"; }
  key(surface, "up");
  key(surface, "right");
  key(surface, "enter");
  if (state.count !== 1) { throw "keyboard accepted a disabled date"; }
  key(surface, "right");
  key(surface, "enter");
  if (state.value !== "2024-03-01" || state.count !== 2) {
    throw "keyboard could not commit the next available date";
  }
}
