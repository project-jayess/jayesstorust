import * as image from "jayess:image";
import { rgba } from "jayess:color";
import { print } from "jayess:console";

function main() {
  const source = image.create(2, 2, rgba(0, 0, 0, 1));
  const size = image.metadata(source);
  if (size.width !== 2 || size.height !== 2 || image.getPixel(source, -1, 0) !== null) { return 1; }
  const alias = image.setPixel(source, 1, 0, rgba(42, 20, 10, 1));
  const first = image.getPixel(source, 1, 0);
  if (alias !== source || first === null || first.red !== 42 || first.green !== 20 || first.blue !== 10 || first.alpha !== 1) { return 2; }
  const copied = image.copy(source);
  image.fillRectAlpha(source, 1, 0, 1, 1, rgba(255, 0, 0, 1));
  const original = image.getPixel(copied, 1, 0);
  const changed = image.getPixel(source, 1, 0);
  if (copied === source || original === null || changed === null || original.red !== 42 || changed.red !== 255) { return 3; }
  image.fillRectAlpha(source, 0, 1, 1, 1, rgba(255, 0, 0, 0.5));
  const blended = image.getPixel(source, 0, 1);
  if (blended === null || blended.red < 127 || blended.red > 129 || blended.alpha !== 1) { return 6; }
  try { image.setPixel(source, 2, 0, rgba(0, 0, 0, 1)); return 4; } catch (message) {
    if (message !== "image.setPixel: pixel coordinates outside image") { return 5; }
  }
  print(42);
  return 42;
}
