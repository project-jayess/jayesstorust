import * as image from "jayess:image";
import { rgba } from "jayess:color";
import { existsSync, removeSync } from "jayess:fs";
import { print } from "jayess:console";

function main() {
  const first = image.create(2, 1, rgba(42, 19, 23, 1));
  const second = image.create(2, 1, rgba(0, 0, 0, 0));
  const frames = [{ image: first, duration: 80 }, { duration: 120, image: second }];
  const encoded = image.encodeAnimatedWebp(frames, { loopCount: 3 });
  const decoded = image.decodeAnimatedWebp(encoded);
  if (decoded.width !== 2 || decoded.height !== 1 || decoded.loopCount !== 3) { return 1; }
  const output = decoded.frames;
  var index = 0;
  for (const frame of output) {
    const color = image.getPixel(frame.image, 0, 0);
    if (color === null) { return 2; }
    if (index === 0 && (frame.duration !== 80 || color.red !== 42 || color.alpha !== 1) ||
        index === 1 && (frame.duration !== 120 || color.alpha !== 0)) { return 3; }
    index = index + 1;
  }
  if (index !== 2) { return 4; }
  const path = "animation-probe.webp";
  if (existsSync(path) || !image.saveAnimatedWebp(frames, path)) { return 5; }
  const loaded = image.loadAnimatedWebp(path);
  removeSync(path);
  if (loaded.loopCount !== 0 || loaded.width !== 2) { return 6; }
  try { image.encodeAnimatedWebp([{ image: first, duration: 0 }]); return 7; } catch (message) {}
  try { image.decodeAnimatedWebp(image.encodeWebp(first)); return 8; } catch (message) {}
  print(42);
  return 42;
}
