import * as canvas from "jayess:canvas";
import { print } from "jayess:console";

function main() {
  const xml = '<scene width="96" height="64"><rectangle id="box" x="8" y="8" w="72" h="48" corners="16 4" outline="#123" outline-thickness="4" fill="#fd7"/></scene>';
  const reference = '<scene width="96" height="64"><rectangle x="8" y="8" w="72" h="48" corners="16 4 16 4" outline="#123" outline-thickness="4" fill="#fd7" opacity="0.5" outline-opacity="0.5"/></scene>';
  const image = canvas.renderScene(xml);
  if (!canvas.savePng(image, "opaque.png")) { return 1; }
  if (!canvas.setAttributes(image, "box", { opacity: "0.5", "outline-opacity": "0.5" })) { return 2; }
  if (!canvas.savePng(image, "faded.png") || !canvas.savePng(canvas.renderScene(reference), "reference.png")) { return 3; }
  if (canvas.setAttributes(image, "box", { corners: "8 -3", opacity: "1" })) { return 4; }
  if (canvas.setAttribute(image, "box", "outline-opacity", "1.2")) { return 5; }
  if (!canvas.savePng(image, "rejected.png")) { return 6; }
  print("Skia XML corners and opacity passed");
  return 42;
}
