import * as window from "jayess:window";
import * as canvas from "jayess:canvas";
import { print } from "jayess:console";
import { scene } from "./scene.js";

function main() {
  const view = window.create({ title: "Jayess Skia | click to redraw", width: 640, height: 360 });
  const surface = scene();
  window.present(view, surface);
  window.show(view);
  while (!window.isClosing(view)) {
    const event = window.waitEvent(view, 250);
    if (event?.type === "mouseDown" && canvas.setAttribute(surface, "indicator", "fill", "#f06f8b")) {
      window.present(view, surface);
    }
  }
  window.close(view);
  print(42);
  return 42;
}
