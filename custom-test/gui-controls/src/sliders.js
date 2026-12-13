import * as canvas from "jayess:canvas";
import { print } from "jayess:console";
import { ScrollArea, Slider } from "@jayess/gui";

function key(surface, key) {
  canvas.dispatchEvent(surface, { type: "keyDown", key });
  canvas.dispatchEvent(surface, { type: "keyUp", key });
}

function gesture(surface, x, y, endX, endY) {
  canvas.dispatchEvent(surface, { type: "mouseDown", x, y, button: "left" });
  canvas.dispatchEvent(surface, { type: "mouseMove", x: endX, y: endY });
  canvas.dispatchEvent(surface, { type: "mouseUp", x: endX, y: endY, button: "left" });
}

function main() {
  const state = { horizontal: 0, vertical: 0, events: 0 };
  const surface = canvas.renderScene(<scene w="200" h="100">
    <Slider id="gain" x={4} y={4} w={100} max={9} step={2}
      onChange={(value = 0) => { state.horizontal = value; state.events = state.events + 1; }}/>
    <Slider id="disabled" x={4} y={42} w={100} disabled={true}
      onChange={(value = 0) => { state.events = state.events + 100; }}/>
    <ScrollArea id="pane" x={110} w={85} h={88} overflowX="hidden" overflowY="auto">
      <Slider id="bias" x={4} y={30} orientation="vertical" h={72} min={-10} max={10} step={5}
        onChange={(value = 0) => { state.vertical = value; }}/>
      <rectangle x="4" y="146" w="4" h="3"/>
    </ScrollArea>
  </scene>);
  gesture(surface, 55, 15, 155, 15);
  if (state.horizontal !== 9 || state.events !== 2) { throw "drag outside the track missed the range endpoint"; }
  key(surface, "left");
  if (state.horizontal !== 8) { throw "keyboard did not reach the preceding valid step"; }
  key(surface, "home");
  if (state.horizontal !== 0) { throw "Home did not select min"; }
  gesture(surface, 92, 15, 92, 15);
  if (state.horizontal !== 9 || state.events !== 5) { throw "click missed the nearest partial endpoint step"; }
  gesture(surface, 80, 48, 95, 48);
  if (state.events !== 5) { throw "disabled slider accepted pointer input"; }

  canvas.dispatchEvent(surface, { type: "wheel", x: 155, y: 60, deltaY: 34 });
  const bounds = canvas.elementBounds(surface, "bias");
  if (bounds === null || bounds.y >= 30) { throw "slider did not move with its scroll pane"; }
  const x = bounds.x + 10;
  gesture(surface, x, bounds.y + bounds.height - 2, x, 1);
  if (state.vertical !== 10) { throw "vertical range did not use scrolled coordinates"; }
  key(surface, "down");
  if (state.vertical !== 5) { throw "vertical keyboard step differs from pointer snapping"; }
  print("Horizontal and vertical sliders passed.");
  return 42;
}
