import * as image from "jayess:image";
import { fromArray } from "jayess:bytes";
import { rgba } from "jayess:color";
import { existsSync, removeSync } from "jayess:fs";
import { print } from "jayess:console";

function main() {
  const source = image.create(2, 1, rgba(0, 0, 0, 0));
  image.setPixel(source, 1, 0, rgba(42, 21, 10, 1));
  const bytes = image.encodePng(source);
  const decoded = image.decodePng(bytes);
  const transparent = image.getPixel(decoded, 0, 0);
  const color = image.getPixel(decoded, 1, 0);
  if (image.width(decoded) !== 2 || transparent === null || transparent.alpha !== 0 ||
      color === null || color.red !== 42 || color.green !== 21 || color.blue !== 10) { return 1; }
  if (image.height(image.decodeImage(bytes)) !== 1) { return 2; }
  try { image.decodeJpeg(bytes); return 3; } catch (message) {
    if (message !== "image.decodeJpeg: image data does not match the requested format") { return 4; }
  }
  try { image.decodeImage(fromArray([1, 2, 3])); return 5; } catch (message) {}
  if (existsSync("skia-codec-probe.png") || !image.savePng(source, "skia-codec-probe.png")) { return 6; }
  const header = image.metadataFromFile("skia-codec-probe.png");
  const loaded = image.loadImage("skia-codec-probe.png");
  removeSync("skia-codec-probe.png");
  if (header.width !== 2 || header.height !== 1 || header.format !== "png" || image.width(loaded) !== 2) { return 7; }
  print(42);
  return 42;
}
