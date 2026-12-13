import * as canvas from "jayess:canvas";
import { ColorPicker } from "@jayess/gui/color";
import { click, clickOption, key, text } from "./input.js";

export function checkInline() {
  const state = { red: 0, alpha: 0, count: 0 };
  const surface = canvas.renderScene(<scene w="350" h="330">
    <ColorPicker id="inline" variant="spectrum" showAlpha={false} value={{ red: 255, green: 0, blue: 0, alpha: 0.2 }}
      onChange={(color = { red: 0, green: 0, blue: 0, alpha: 1 }) => {
        state.red = color.red;
        state.alpha = color.alpha;
        state.count = state.count + 1;
      }}/>
  </scene>);
  const board = "inline--colors";
  const plane = canvas.elementBounds(surface, `${board}--plane`);
  if (plane === null) { throw "spectrum did not open"; }
  const primary = canvas.getPixel(surface, plane.x + plane.width - 6, plane.y + 4);
  if (primary === null || primary.red < 230 || primary.green > 30 || primary.blue > 30) { throw "spectrum gradient did not paint"; }
  click(surface, plane.x + plane.width / 2, plane.y + plane.height / 2);
  if (state.count !== 1 || state.red < 124 || state.red > 131 || state.alpha !== 0.2) {
    throw "spectrum pointer did not use its saturation and value coordinates";
  }
  key(surface, "up");
  if (state.count !== 2 || state.red <= 128) { throw "spectrum keyboard input did not adjust value"; }
  clickOption(surface, { id: `${board}--tab-channels` });
  if (canvas.elementBounds(surface, `${board}--lane-opacity`) !== null) { throw "opacity lane should be hidden"; }
  clickOption(surface, { id: `${board}--rgba` });
  text(surface, "255, 0, 0", true);
  key(surface, "enter");
  if (state.red !== 255 || state.alpha !== 0.2 || state.count !== 3) { throw "RGB edit changed hidden opacity"; }
}
