import * as canvas from "jayess:canvas";
import { ColorPicker } from "@jayess/gui/color";
import { click, clickOption, key, text } from "./input.js";

export function checkPopup() {
  const state = { red: 0, green: 0, blue: 0, alpha: 0, count: 0 };
  const surface = canvas.renderScene(<scene w="340" h="412">
    <ColorPicker id="paint" x={8} y={8} w={320} presentation="popover" variant="palette"
      value={{ red: 0, green: 0, blue: 255, alpha: 0.4 }}
      onChange={(color = { red: 0, green: 0, blue: 0, alpha: 1 }) => {
        state.red = color.red;
        state.green = color.green;
        state.blue = color.blue;
        state.alpha = color.alpha;
        state.count = state.count + 1;
      }}/>
  </scene>);
  const board = "paint--colors";
  click(surface, 96, 24);
  clickOption(surface, { id: `${board}--swatch-4` });
  clickOption(surface, { id: `${board}--tab-wheel` });
  const wheel = canvas.elementBounds(surface, `${board}--wheel-area`);
  if (wheel === null) { throw "hue wheel did not open"; }
  const stop = canvas.getPixel(surface, wheel.x + 9, wheel.y + wheel.height / 2);
  if (stop === null || stop.green < 180 || stop.blue < 180 || stop.red > 80) { throw "hue wheel did not paint its sweep"; }
  clickOption(surface, { id: `${board}--tab-channels` });
  if (canvas.textValue(surface, `${board}--hex`) !== "#e8867566" || state.count !== 0) {
    throw "palette selection lost alpha or committed the draft on a view switch";
  }
  clickOption(surface, { id: `${board}--hex` });
  text(surface, "#4080c080", true);
  key(surface, "enter");
  clickOption(surface, { id: `${board}--hsl` });
  text(surface, "120, 100, 50", true);
  key(surface, "enter");
  if (canvas.textValue(surface, `${board}--hex`) !== "#00ff0080") { throw "HSL and hex editors disagreed"; }
  key(surface, "escape");
  if (state.count !== 0 || canvas.elementBounds(surface, board) !== null || canvas.focusedElement(surface) !== "paint") {
    throw "Escape did not cancel the draft and restore focus";
  }
  key(surface, "enter");
  if (canvas.textValue(surface, `${board}--hex`) !== "#0000ff66") { throw "Cancel did not restore RGBA"; }
  clickOption(surface, { id: `${board}--rgba` });
  text(surface, "10, 20, 30, 0.25", true);
  key(surface, "enter");
  clickOption(surface, { id: `${board}--apply` });
  if (state.red !== 10 || state.green !== 20 || state.blue !== 30 || state.alpha !== 0.25 || state.count !== 1) {
    throw "Apply did not commit the RGBA edit exactly once";
  }
  key(surface, "enter");
  clickOption(surface, { id: `${board}--rgba` });
  text(surface, "200, 200, 200, 0.8", true);
  key(surface, "enter");
  clickOption(surface, { id: `${board}--cancel` });
  if (canvas.focusedElement(surface) !== "paint" || state.count !== 1) { throw "Cancel changed the committed selection"; }
  key(surface, "enter");
  if (canvas.textValue(surface, `${board}--hex`) !== "#0a141e40") { throw "cancelled channels did not roll back"; }
}
