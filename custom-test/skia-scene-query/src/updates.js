import * as canvas from "jayess:canvas";
import { get, set } from "jayess:object";
import { hitId } from "./geometry.js";

export function checkUpdates(surface, scene) {
  const group = canvas.findElement(surface, "stack");
  const hidden = canvas.findElement(surface, "hidden");
  const first = canvas.findElement(surface, "first");
  if (group?.tag !== "group" || hidden?.id !== "hidden" || first === null ||
      canvas.findElement(surface, "absent") !== null || hitId(surface, 42, 9) !== "first") {
    throw "stable ID lookup returned an unexpected element";
  }
  set(first.attributes, "fill", "#000");
  const copied = canvas.findElement(surface, "first");
  if (copied === null || get(copied.attributes, "fill") !== "#49a") {
    throw "writing to a lookup changed the scene";
  }
  if (!canvas.setAttribute(surface, "first", "visible", "false") || hitId(surface, 42, 9) !== "dots") {
    throw "hit tests did not follow scene reflow";
  }
  const updated = canvas.findElement(surface, "first");
  if (updated === null || get(updated.attributes, "visible") !== "false" ||
      get(first.attributes, "visible") !== null) {
    throw "element snapshots did not preserve their attributes";
  }

  const copy = canvas.create(52, 52);
  canvas.translate(copy, 20, 20);
  canvas.clipRect(copy, 0, 0, 1, 1);
  canvas.drawScene(copy, scene);
  if (hitId(copy, 42, 9) !== "first" || hitId(copy, 18, 14) !== "front" ||
      hitId(copy, 53, 9) !== null) {
    throw "queries did not use the target surface and its own attached scene";
  }
}
