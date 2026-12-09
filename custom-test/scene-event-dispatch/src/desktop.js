import { dispatchEvent } from "jayess:canvas";
import { print } from "jayess:console";
import { argv } from "jayess:process";
import * as window from "jayess:window";
import { makeScene } from "./scene.js";

function smokeMode() {
  for (const arg of argv()) {
    if (arg === "--smoke") { return true; }
  }
  return false;
}

function main() {
  const surface = makeScene();
  const view = window.create({ title: "Scene event dispatch", width: 120, height: 64 });
  const smoke = smokeMode();
  window.show(view);
  window.requestRender(view, surface);
  var attempts = 0;
  while (!window.shouldClose(view)) {
    if (smoke && attempts === 40) {
      window.close(view);
      throw "window did not present a frame";
    }
    attempts++;
    const event = window.waitEvent(view, 250);
    if (event === null) { continue; }
    if (dispatchEvent(surface, event)) { window.requestRender(view, surface); }
    if (smoke && event.type === "presented") { window.requestClose(view); }
  }
  window.close(view);
  print(42);
  return 42;
}
