import * as canvas from "jayess:canvas";
import { print } from "jayess:console";

function main() {
  const surface = canvas.create(12, 10);
  const initial = canvas.currentClip(surface);
  if (initial.width !== 12 || initial.height !== 10) { return 1; }
  canvas.translate(surface, 2, 3);
  canvas.pushClip(surface, 0, 0, 8, 8);
  canvas.saveState(surface);
  canvas.pushClip(surface, 4, 0, 12, 2);
  const nested = canvas.currentClip(surface);
  if (nested.x !== 6 || nested.y !== 3 || nested.width !== 4 || nested.height !== 2) { return 2; }
  canvas.clipRect(surface, 40, 40, 1, 1);
  const empty = canvas.currentClip(surface);
  if (empty.width !== 0 || empty.height !== 0) { return 3; }
  canvas.popClip(surface);
  canvas.popClip(surface);
  canvas.restoreState(surface);
  const restored = canvas.currentClip(surface);
  if (restored.x !== 2 || restored.y !== 3 || restored.width !== 8 || restored.height !== 7) { return 4; }
  const red = { red: 255, green: 0, blue: 0, alpha: 1 };
  canvas.clear(surface, red);
  const outside = canvas.getPixel(surface, 1, 3);
  const inside = canvas.getPixel(surface, 2, 3);
  if (outside === null || outside.alpha !== 0 || inside === null || inside.red !== 255) { return 5; }
  canvas.popClip(surface);
  try {
    canvas.popClip(surface);
    return 6;
  } catch (message) {
    if (message !== "canvas.popClip: no pushed clip") { return 7; }
  }
  print(42);
  return 42;
}
