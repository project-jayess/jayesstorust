import * as canvas from "jayess:canvas";
import { print } from "jayess:console";

function main() {
  const scene = canvas.parseScene('<scene width="64" height="64"><group id="group"><rectangle id="tile" width="24" height="24" fill="#f00"/></group></scene>');
  const image = canvas.drawScene(canvas.create(64, 64), scene);
  const copy = canvas.drawScene(canvas.create(64, 64), scene);
  if (!canvas.savePng(image, "before.png")) { return 1; }
  if (!canvas.setAttribute(image, "group", "x", "16")) { return 2; }
  if (!canvas.savePng(image, "moved.png")) { return 3; }
  if (!canvas.setAttributes(image, "tile", { width: "32", fill: "#0f0" })) { return 4; }
  if (!canvas.savePng(image, "after.png")) { return 5; }
  if (canvas.setAttributes(image, "tile", { fill: "#00f", width: "-1" })) { return 6; }
  if (canvas.setAttribute(image, "missing", "fill", "#00f")) { return 7; }
  if (canvas.setAttribute(image, "tile", "id", "new")) { return 8; }
  if (!canvas.savePng(image, "rejected.png") || !canvas.savePng(copy, "copy.png")) { return 9; }
  print("Skia scene mutation passed");
  return 42;
}
