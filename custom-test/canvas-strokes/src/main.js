import * as canvas from "jayess:canvas";
import { print } from "jayess:console";

function alpha(surface, x, y) {
  const pixel = canvas.getPixel(surface, x, y);
  if (pixel === null) { return -1; }
  return pixel.alpha;
}

function main() {
  const red = { red: 255, green: 0, blue: 0, alpha: 1 };
  const surface = canvas.create(32, 16);
  const alias = canvas.drawRect(surface, 3, 3, 8, 8, red, { strokeWidth: 2 });
  canvas.drawEllipse(surface, 16, 3, 10, 8, red, { strokeWidth: 2 });
  canvas.drawLine(surface, 3, 14.5, 26, 14.5, red);
  canvas.drawPixel(surface, 30, 1, red);
  if (alias !== surface || alpha(surface, 3, 6) !== 1 || alpha(surface, 7, 7) !== 0) { return 1; }
  if (alpha(surface, 21, 3) <= 0 || alpha(surface, 21, 7) !== 0) { return 2; }
  if (alpha(surface, 14, 14) !== 1 || alpha(surface, 30, 1) !== 1) { return 3; }
  const copy = canvas.copy(surface);
  const target = canvas.create(34, 18);
  canvas.drawCanvas(target, copy, 1, 1);
  if (copy === surface || alpha(target, 31, 2) !== 1) { return 4; }
  print(42);
  return 42;
}
