import * as image from "jayess:image";
import { fromUtf8, toUtf8 } from "jayess:bytes";
import { existsSync, removeSync } from "jayess:fs";
import { print } from "jayess:console";

function main() {
  const source = image.decodePpm(fromUtf8("P3\n# two pixels\n2 1\n255\n255 0 0  19 23 42 # end\n"));
  if (toUtf8(image.encodePpm(source)) !== "P3\n2 1\n255\n255 0 0 19 23 42\n") { return 1; }
  const grayBytes = image.encodePgm(source);
  if (toUtf8(grayBytes) !== "P2\n2 1\n255\n76 24\n") { return 2; }
  const gray = image.decodeImage(grayBytes);
  const shade = image.getPixel(gray, 0, 0);
  if (shade === null || shade.red !== 76 || shade.green !== 76 || shade.blue !== 76 || shade.alpha !== 1) { return 3; }
  const path = "netpbm-probe.pgm";
  if (existsSync(path) || !image.savePgm(gray, path)) { return 4; }
  const header = image.metadataFromFile(path);
  const loaded = image.loadPgm(path);
  removeSync(path);
  if (header.width !== 2 || header.height !== 1 || header.format !== "pgm" || image.width(loaded) !== 2) { return 5; }
  try { image.decodePgm(fromUtf8("P2 2 1 255 42")); return 6; } catch (message) {}
  try { image.decodePgm(fromUtf8("P2 1 1 255 42 43")); return 7; } catch (message) {}
  try { image.decodePpm(grayBytes); return 8; } catch (message) {}
  print(42);
  return 42;
}
