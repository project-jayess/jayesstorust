import * as canvas from "jayess:canvas";
import * as image from "jayess:image";
import { rgba } from "jayess:color";
import { print } from "jayess:console";
import { completion, next } from "jayess:iterator";

function* prepare(surface, scene) {
  try {
    return { surface: surface, scene: scene };
  } finally {
    yield 1;
  }
}

function main() {
  const xml = '<scene width="2" height="2"><rectangle width="2" height="2" fill="#000"/></scene>';
  const scene = canvas.parseScene(xml);
  const surface = canvas.drawScene(canvas.create(2, 2), scene);
  const iterator = prepare(surface, scene);
  const example = { surface: canvas.create(1, 1), scene: canvas.parseScene(xml) };
  const first = next(iterator);
  if (first.value !== 1) { return 1; }
  const pending = completion(iterator, example);
  if (pending.done || pending.value !== null) { return 2; }
  image.setPixel(surface, 0, 0, rgba(42, 0, 0, 1));
  next(iterator);
  const done = completion(iterator, example);
  const result = done.value;
  if (!done.done || result === null || result.surface !== surface || result.scene !== scene) { return 3; }
  const pixel = image.getPixel(result.surface, 0, 0);
  if (pixel === null || pixel.red !== 42) { return 4; }
  print(pixel.red);
  return 42;
}
