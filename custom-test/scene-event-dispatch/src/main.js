import * as canvas from "jayess:canvas";
import { print } from "jayess:console";
import { makeScene } from "./scene.js";

function main() {
  const surface = makeScene();
  const other = makeScene();
  var state = "";
  const listener = canvas.addEventListener(surface, "statechange", (event, active) => {
    if (event.pressed) { state = event.targetId; }
    else { state = ""; }
    if (canvas.dispatchEvent(active, { type: "mouseLeave" })) { throw "dispatch reentered"; }
  });
  canvas.dispatchEvent(surface, { type: "mouseMove", x: 20, y: 20 });
  canvas.dispatchEvent(surface, { type: "mouseDown", x: 20, y: 20, button: "left" });
  if (state !== "first") { throw "press did not reach the hit element"; }
  const active = canvas.getPixel(surface, 20, 20);
  const untouched = canvas.getPixel(other, 20, 20);
  if (active?.red !== 255 || untouched?.red !== 34) { throw "scene listener did not repaint independently"; }

  var order = "";
  for (const event of canvas.dispatchEvent(surface, { type: "mouseMove", x: 60, y: 20 })) {
    order = `${order}/${event.type}/${event.targetId}`;
  }
  const cleared = canvas.getPixel(surface, 20, 20);
  if (order !== "/mouseout/first/mouseover/second" || cleared?.red !== 34) { throw "hover order changed"; }
  canvas.dispatchEvent(surface, { type: "mouseUp", x: 60, y: 20, button: "left" });
  if (state !== "" || canvas.removeEventListener(surface, "statechange", listener) !== 1) {
    throw "release or listener removal failed";
  }
  print(42);
  return 42;
}
