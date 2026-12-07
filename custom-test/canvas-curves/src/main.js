import * as canvas from "jayess:canvas";
import { print } from "jayess:console";

function opacity(surface, x, y) {
  const pixel = canvas.getPixel(surface, x, y);
  if (pixel === null) { return -1; }
  return pixel.alpha;
}

function main() {
  const red = { red: 255, green: 0, blue: 0, alpha: 1 };
  const surface = canvas.create(32, 26);
  canvas.quadraticCurve(surface, 2, 10, 8, 0, 14, 10, red, { strokeWidth: 4 });
  canvas.saveState(surface);
  canvas.translate(surface, 14, 0);
  canvas.clipRect(surface, 5, 0, 12, 12);
  canvas.bezierCurve(surface, 2, 10, 2, 2, 14, 2, 14, 10, red, { strokeWidth: 4 });
  canvas.restoreState(surface);
  if (opacity(surface, 8, 5) !== 1 || opacity(surface, 22, 4) !== 1) { return 1; }
  if (opacity(surface, 8, 10) !== 0 || opacity(surface, 17, 7) !== 0) { return 2; }

  canvas.drawCapsule(surface, 2, 15, 12, 8, red, { strokeWidth: 2 });
  canvas.fillCapsule(surface, 18, 15, 12, 8, red);
  if (opacity(surface, 8, 15) !== 1 || opacity(surface, 8, 19) !== 0) { return 3; }
  if (opacity(surface, 24, 19) !== 1 || opacity(surface, 18, 15) !== 0) { return 4; }
  try {
    canvas.fillCapsule(surface, 0, 0, -1, 8, red);
    return 5;
  } catch (message) {
    if (message !== "canvas capsule: dimensions must be nonnegative") { return 6; }
  }
  print(42);
  return 42;
}
