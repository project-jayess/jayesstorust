import * as image from "jayess:image";
import { equals, fromUtf8 } from "jayess:bytes";
import { rgba } from "jayess:color";
import { existsSync, removeSync } from "jayess:fs";
import { print } from "jayess:console";

function main() {
  const source = image.create(3, 1, rgba(0, 0, 0, 0));
  image.setPixel(source, 1, 0, rgba(42, 19, 23, 1));
  image.setPixel(source, 2, 0, rgba(0, 0, 0, 0.5));
  const data = image.encodeWebp(source);
  if (!equals(data, image.encodeWebp(source))) { return 1; }
  const decoded = image.decodeWebp(data);
  const transparent = image.getPixel(decoded, 0, 0);
  const opaque = image.getPixel(decoded, 1, 0);
  const translucent = image.getPixel(decoded, 2, 0);
  if (transparent === null || transparent.alpha !== 0 || opaque === null || opaque.red !== 42 ||
      opaque.green !== 19 || opaque.blue !== 23 || translucent === null || translucent.alpha !== 128 / 255) { return 2; }
  if (image.width(image.decodeImage(data)) !== 3) { return 3; }
  try { image.decodeWebp(fromUtf8("RIFFWEBP")); return 4; } catch (message) {}
  const path = "webp-probe.bin";
  if (existsSync(path) || !image.saveWebp(source, path)) { return 5; }
  const metadata = image.metadataFromFile(path);
  const loaded = image.loadImage(path);
  const typed = image.loadWebp(path);
  removeSync(path);
  if (metadata.format !== "webp" || metadata.width !== 3 || metadata.height !== 1 ||
      image.width(loaded) !== 3 || image.width(typed) !== 3) { return 6; }
  print(42);
  return 42;
}
