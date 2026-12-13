import * as canvas from "jayess:canvas";
import * as window from "jayess:window";
import { millis } from "jayess:time";
import { print } from "jayess:console";
import { click, key } from "./smoke-input.js";

export function smokeDates({ surface, state }) {
  const range = "two-month-range--calendar";
  if (canvas.textValue(surface, "localized-date--calendar--weekday-0") !== "Di") {
    throw "Calendar locale did not reorder the week";
  }
  // The range uses Monday-first February and March 2024 grids.
  click(surface, `${range}--cell-31`);
  click(surface, `${range}--cell-50`);
  if (state.dateChanges !== 0) { throw "Disabled date did not block the range"; }
  click(surface, `${range}--cell-47`);
  if (state.dateChanges !== 1 || state.note !== "Selected 2024-02-29 through 2024-03-02") {
    throw "Leap-day range selection failed";
  }
  print("Localized calendar, leap-day range, and disabled date passed");
}

export function smokeColorsAndClocks({ host, surface, state }) {
  const initial = canvas.textValue(surface, "local-clock");
  const board = "live-color--colors";
  click(surface, `${board}--tab-palette`);
  click(surface, `${board}--swatch-4`);
  click(surface, `${board}--tab-wheel`);
  if (canvas.elementBounds(surface, `${board}--wheel-area`) === null) { throw "Color wheel was not shown"; }
  click(surface, `${board}--tab-channels`);
  click(surface, `${board}--hex`);
  canvas.replaceTextValue(surface, `${board}--hex`, "#4080c080");
  key(surface, "enter");
  if (state.colorChanges < 2 || canvas.textValue(surface, `${board}--hex`) !== "#4080c080") {
    throw "Color channel edit did not commit RGBA";
  }
  click(surface, "draft-color");
  const before = state.colorChanges;
  click(surface, "draft-color--colors--swatch-4");
  key(surface, "escape");
  if (state.colorChanges !== before || canvas.elementBounds(surface, "draft-color--colors") !== null) {
    throw "Cancel did not discard the color draft";
  }
  const deadline = millis() + 2500;
  while (millis() < deadline) {
    window.waitEvent(host, 25);
    if (canvas.textValue(surface, "local-clock") !== initial) {
      print("Color views, channel edits, draft cancellation, and live clock passed");
      return;
    }
  }
  throw "Live clock did not tick";
}
