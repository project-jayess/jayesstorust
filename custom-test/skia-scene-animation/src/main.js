import * as canvas from "jayess:canvas";
import { print } from "jayess:console";

function main() {
  const xml = '<scene w="48" h="40"><image src="./frames.gif" autoplay="true" loopcount="2" xy="(6,6)" w="30" h="24"/></scene>';
  const scene = canvas.parseScene(xml);
  const surface = canvas.drawScene(canvas.create(48, 40), scene);
  const other = canvas.drawScene(canvas.create(48, 40), scene);
  if (!canvas.savePng(surface, "first.png")) { return 1; }
  if (canvas.tickAnimations(surface, 99) || !canvas.tickAnimations(surface, 1)) { return 2; }
  if (!canvas.savePng(surface, "second.png") || !canvas.savePng(other, "independent.png")) { return 3; }
  if (!canvas.tickAnimations(surface, 100) || !canvas.savePng(surface, "loop.png")) { return 4; }
  if (!canvas.tickAnimations(surface, 200) || canvas.tickAnimations(surface, 100)) { return 5; }
  if (!canvas.savePng(surface, "finished.png")) { return 6; }
  print("Skia XML animation timing passed");
  return 42;
}
