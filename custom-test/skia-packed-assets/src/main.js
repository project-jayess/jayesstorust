import { getPixel, width } from "jayess:canvas";
import { print } from "jayess:console";
import { makeScene } from "./bundle/scene.js";

function main() {
  const scene = makeScene();
  const left = getPixel(scene, 0, 0);
  const right = getPixel(scene, 3, 0);
  if (width(scene) !== 4 || left?.red !== 42 || right?.green !== 42) {
    throw "packed XML and image did not render the expected pixels";
  }
  print(42);
  return 42;
}
