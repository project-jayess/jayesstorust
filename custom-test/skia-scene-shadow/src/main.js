import * as canvas from "jayess:canvas";
import { print } from "jayess:console";

function main() {
  const image = canvas.renderScene('<scene w="96" h="58"><rectangle id="tile" xy="(8,8)" w="22" h="22" corners="4" fill="rgb(24, 180, 90)" shadow="25 8 2 3 rgba(20, 30, 80, 0.6)"/></scene>');
  const moved = canvas.renderScene('<scene w="96" h="58"><rectangle xy="(38,20)" w="22" h="22" corners="4" fill="#18b45a" shadow="25 8 2 3 rgba(20,30,80,0.6)"/></scene>');
  if (!canvas.savePng(image, "shadow.png")) { return 1; }
  if (!canvas.setAttribute(image, "tile", "xy", "(38,20)")) { return 2; }
  if (canvas.setAttribute(image, "tile", "shadow", "25 8 -2 #123")) { return 3; }
  if (!canvas.savePng(image, "moved.png") || !canvas.savePng(moved, "reference.png")) { return 4; }
  if (!canvas.setAttribute(image, "tile", "visible", "false") || !canvas.savePng(image, "hidden.png")) { return 5; }
  if (!canvas.savePng(canvas.create(96, 58), "empty.png")) { return 6; }
  print("Skia XML shadows passed");
  return 42;
}
