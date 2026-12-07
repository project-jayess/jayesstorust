import * as image from "jayess:image";
import { rgba } from "jayess:color";
import { print } from "jayess:console";

function redAt(source, x, y) {
  const pixel = image.getPixel(source, x, y);
  if (pixel === null) { return -1; }
  return pixel.red;
}

function main() {
  const source = image.create(2, 3, rgba(0, 0, 0, 1));
  image.setPixel(source, 0, 0, rgba(19, 0, 0, 1));
  image.setPixel(source, 1, 2, rgba(23, 0, 0, 1));
  const crop = image.subimage(source, 1, 2, 1, 1);
  const scaled = image.resizeNearest(source, 4, 6);
  if (crop === source || redAt(crop, 0, 0) !== 23 || redAt(scaled, 1, 1) !== 19 || redAt(scaled, 2, 1) !== 0) { return 1; }
  const horizontal = image.flipHorizontal(source);
  const vertical = image.flipVertical(source);
  const rotated = image.rotate90(source);
  if (redAt(horizontal, 1, 0) !== 19 || redAt(vertical, 0, 2) !== 19 ||
      image.width(rotated) !== 3 || image.height(rotated) !== 2 ||
      redAt(rotated, 2, 0) !== 19 || redAt(rotated, 0, 1) !== 23) { return 2; }
  if (image.blit(source, source, 1, 0) !== source || redAt(source, 1, 0) !== 19) { return 3; }
  const transparent = image.create(1, 1, rgba(0, 0, 0, 0));
  image.transparentBlit(source, transparent, 1, 0);
  if (redAt(source, 1, 0) !== 19) { return 4; }
  image.blit(source, transparent, 1, 0);
  const cleared = image.getPixel(source, 1, 0);
  if (cleared === null || cleared.alpha !== 0 || redAt(crop, 0, 0) !== 23) { return 5; }
  if (image.copyRect(source, -1, 0, 2, 1, 0, 1) !== source || redAt(source, 1, 1) !== 19 ||
      image.copyRect(source, 0, 0, 2, 2, 0, 1) !== source || redAt(source, 0, 1) !== 19 ||
      redAt(source, 1, 2) !== 19) { return 7; }
  try { image.crop(source, 0, 0, 5, 5); return 6; } catch (message) {}
  print(42);
  return 42;
}
