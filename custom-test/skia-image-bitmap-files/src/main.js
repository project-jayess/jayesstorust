import * as image from "jayess:image";
import { fromArray } from "jayess:bytes";
import { rgba } from "jayess:color";
import { existsSync, removeSync, writeBytesSync } from "jayess:fs";
import { print } from "jayess:console";

function redAt(raster, x, y) {
  const color = image.getPixel(raster, x, y);
  if (color === null) { return -1; }
  return color.red;
}

function main() {
  const bmp = "bitmap-probe.bmp";
  const tga = "bitmap-probe.TGA";
  if (existsSync(bmp) || existsSync(tga)) { return 1; }
  const source = image.create(3, 2, rgba(0, 0, 0, 1));
  image.setPixel(source, 0, 0, rgba(19, 0, 0, 1));
  image.setPixel(source, 2, 1, rgba(23, 0, 0, 1));
  if (!image.saveBmp(source, bmp) || !image.saveTga(source, tga)) { return 2; }
  const bitmap = image.loadBmp(bmp);
  const texture = image.loadImage(tga);
  const bmpMetadata = image.metadataFromFile(bmp);
  const tgaMetadata = image.metadataFromFile(tga);
  if (bmpMetadata.format !== "bmp" || tgaMetadata.format !== "tga" || bmpMetadata.width !== 3 || tgaMetadata.height !== 2 ||
      redAt(bitmap, 0, 0) !== 19 || redAt(bitmap, 2, 1) !== 23 ||
      redAt(texture, 0, 0) !== 19 || redAt(texture, 2, 1) !== 23) { return 3; }

  writeBytesSync(tga, fromArray([0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 0, 1, 0, 24, 48, 0, 0, 23, 0, 0, 19]));
  const rightFirst = image.loadTga(tga);
  if (redAt(rightFirst, 0, 0) !== 19 || redAt(rightFirst, 1, 0) !== 23) { return 4; }
  writeBytesSync(tga, fromArray([0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 0, 1, 0, 24, 32]));
  try { image.loadTga(tga); return 5; } catch (message) {
    if (message !== "image.loadTga: truncated TGA pixel data") { return 6; }
  }
  removeSync(bmp);
  removeSync(tga);
  print(42);
  return 42;
}
