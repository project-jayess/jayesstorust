import * as canvas from "jayess:canvas";
import * as window from "jayess:window";
import { argv } from "jayess:process";
import { selectScene } from "./view.js";

function dispatch(surface, event, view) {
  const x = event.x;
  const y = event.y;
  if (x !== null && y !== null) {
    return canvas.dispatchEvent(surface, { ...event,
      x: x * canvas.width(surface) / window.width(view),
      y: y * canvas.height(surface) / window.height(view) });
  }
  return canvas.dispatchEvent(surface, event);
}

function main() {
  var smoke = false;
  for (const arg of argv()) { if (arg === "--smoke") { smoke = true; } }
  const state = { value: "", count: 0 };
  const surface = canvas.renderScene(selectScene(state));
  canvas.dispatchEvent(surface, { type: "wheel", x: 12, y: 32, deltaY: 90 });
  const view = window.create({ title: "Jayess Select", width: 496, height: 340 });
  window.show(view);
  window.requestRender(view, surface);
  var attempts = 0;
  while (!window.shouldClose(view)) {
    if (smoke && attempts === 60) { throw "Select window did not present"; }
    attempts = attempts + 1;
    const event = window.waitEvent(view, 50);
    if (event === null) { continue; }
    if (dispatch(surface, event, view)) { window.requestRender(view, surface); }
    if (smoke && event.type === "presented") { window.requestClose(view); }
  }
  window.close(view);
  return 42;
}
