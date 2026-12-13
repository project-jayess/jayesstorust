import * as canvas from "jayess:canvas";
import * as window from "jayess:window";
import { argv } from "jayess:process";
import { view as controls } from "./view.js";

function dispatch(surface, event, view) {
  const x = event.x;
  const y = event.y;
  if (x !== null && y !== null) {
    return canvas.dispatchEvent(surface, { ...event,
      x: x * 180 / window.width(view), y: y * 112 / window.height(view) });
  }
  return canvas.dispatchEvent(surface, event);
}

function main() {
  var smoke = false;
  for (const arg of argv()) { if (arg === "--smoke") { smoke = true; } }
  const state = { clicks: 0, checked: false, changes: 0 };
  const surface = canvas.renderScene(controls(state));
  const view = window.create({ title: "Jayess GUI controls", width: 540, height: 336 });
  window.show(view);
  window.requestRender(view, surface);
  var attempts = 0;
  while (!window.shouldClose(view)) {
    if (smoke && attempts === 60) { throw "GUI window did not present a frame"; }
    attempts = attempts + 1;
    const event = window.waitEvent(view, 50);
    if (event !== null) {
      if (dispatch(surface, event, view)) {
        canvas.setAttribute(surface, "status", "text", `Clicks: ${state.clicks}   Checked: ${state.checked}`);
        window.requestRender(view, surface);
      }
      if (smoke && event.type === "presented") { window.requestClose(view); }
    }
    if (canvas.tickTextCursor(surface)) { window.requestRender(view, surface); }
  }
  window.close(view);
  return 42;
}
