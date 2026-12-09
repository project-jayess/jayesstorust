import * as canvas from "jayess:canvas";
import { print } from "jayess:console";
import { checkGeometry } from "./geometry.js";
import { markup } from "./scene.js";
import { checkUpdates } from "./updates.js";

function main() {
  const surface = canvas.create(96, 52);
  if (canvas.findElement(surface, "base") !== null || canvas.hitElement(surface, 4, 3) !== null) {
    throw "a canvas without a scene produced a hit";
  }
  const scene = canvas.parseScene(markup());
  canvas.drawScene(surface, scene);
  checkGeometry(surface);
  checkUpdates(surface, scene);
  print(42);
  return 42;
}
