import * as canvas from "jayess:canvas";
import { mutable, snapshot } from "jayess:array";
import { print } from "jayess:console";

function opacity(surface, x, y) {
  const pixel = canvas.getPixel(surface, x, y);
  if (pixel === null) { return -1; }
  return pixel.alpha;
}

function main() {
  const red = { red: 255, green: 0, blue: 0, alpha: 1 };
  const surface = canvas.create(32, 24);
  const corners = mutable([{ x: 2, y: 2 }, { y: 2, x: 10 }, { x: 10, y: 10 }, { x: 2, y: 10 }]);
  canvas.drawPolyline(surface, corners, red, { strokeWidth: 2 });
  if (opacity(surface, 5, 2) !== 1 || opacity(surface, 2, 6) !== 0) { return 1; }
  canvas.drawPolygon(surface, snapshot(corners), red, { strokeWidth: 2 });
  if (opacity(surface, 2, 6) !== 1 || opacity(surface, 6, 6) !== 0) { return 2; }

  canvas.translate(surface, 14, 0);
  canvas.clipRect(surface, 0, 0, 8, 24);
  canvas.fillPolygon(surface, [{ x: 1, y: 2 }, { x: 10, y: 2 }, { x: 10, y: 10 }, { x: 1, y: 10 }], red);
  canvas.fillTriangle(surface, [{ x: 1, y: 12 }, { x: 7, y: 12 }, { x: 4, y: 20 }], red);
  if (opacity(surface, 18, 5) !== 1 || opacity(surface, 22, 5) !== 0 || opacity(surface, 18, 15) !== 1) { return 3; }
  try {
    canvas.drawTriangle(surface, [{ x: 0, y: 0 }], red);
    return 4;
  } catch (message) {
    if (message !== "canvas path: a triangle requires exactly three points") { return 5; }
  }
  print(42);
  return 42;
}
