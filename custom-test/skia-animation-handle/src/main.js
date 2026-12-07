import * as canvas from "jayess:canvas";
import { loadAnimation } from "jayess:image";
import { print } from "jayess:console";

function main() {
  const motion = loadAnimation("./frames.gif");
  const backdrop = canvas.create(2, 2);
  const options = { images: { motion: motion, backdrop: backdrop } };
  const xml = '<scene w="32" h="32"><image src="backdrop" w="32" h="32"/><image src="motion" autoplay="true" w="32" h="32"/></scene>';
  const first = canvas.renderScene(xml, options);
  const second = canvas.renderScene(xml, options);
  if (!canvas.savePng(first, "initial.png")) { return 1; }
  if (!canvas.tickAnimations(first, 100) || !canvas.savePng(first, "advanced.png")) { return 2; }
  if (!canvas.savePng(second, "independent.png")) { return 3; }
  print("Shared Skia animation handle passed");
  return 42;
}
