import * as canvas from "jayess:canvas";
import * as image from "jayess:image";
import { print } from "jayess:console";

function redAt(surface, x, y) {
  const pixel = canvas.getPixel(surface, x, y);
  if (pixel === null || pixel.alpha === 0) { return -1; }
  return pixel.red;
}

function main() {
  const red = { red: 255, green: 0, blue: 0, alpha: 1 };
  const blue = { red: 0, green: 0, blue: 255, alpha: 1 };
  const surface = canvas.create(12, 10);
  const saved = canvas.saveState(surface);
  canvas.translate(saved, 3, 2);
  canvas.scale(surface, 2, 2);
  canvas.clipRect(surface, 0, 0, 3, 2);
  canvas.clipRect(surface, 1, 0, 3, 2);
  canvas.translate(surface, 1, 0);
  canvas.fillRect(surface, -3, -3, 10, 10, red);
  if (saved !== surface || redAt(surface, 5, 2) !== 255 || redAt(surface, 8, 5) !== 255) { return 1; }
  if (redAt(surface, 4, 2) !== -1 || redAt(surface, 9, 2) !== -1) { return 2; }
  image.setPixel(surface, 0, 0, red);
  if (redAt(surface, 0, 0) !== 255) { return 3; }
  canvas.saveState(surface);
  canvas.clipRect(surface, 20, 20, 1, 1);
  canvas.clear(surface, blue);
  if (redAt(surface, 5, 2) !== 255) { return 4; }
  canvas.restoreState(surface);
  canvas.clear(surface, blue);
  if (redAt(surface, 5, 2) !== 0 || redAt(surface, 0, 0) !== 255) { return 5; }
  canvas.restoreState(surface);
  canvas.drawPixel(surface, 1, 1, red);
  if (redAt(surface, 1, 1) !== 255) { return 6; }
  print(42);
  return 42;
}
