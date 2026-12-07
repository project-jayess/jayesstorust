import * as canvas from "jayess:canvas";
import { print } from "jayess:console";

function main() {
  const xml = '<scene w="144" h="70" background="#fff"><text id="label" xy="(8,8)" w="128" h="54" padding="4" font-size="20" fill="#153" text-align-x="center" text-align-y="middle">Jayess &amp; Rust</text></scene>';
  const expected = '<scene w="144" h="70" background="#fff"><text xy="(8,8)" w="128" h="54" padding="4" font-size="20" font-color="#153" text-align-x="center" text-align-y="middle" text="Native"/></scene>';
  const image = canvas.renderScene(xml);
  if (!canvas.savePng(image, "original.png")) { return 1; }
  if (!canvas.setAttribute(image, "label", "text", "Native")) { return 2; }
  if (canvas.setAttribute(image, "label", "font-size", "0")) { return 3; }
  if (!canvas.savePng(image, "updated.png") || !canvas.savePng(canvas.renderScene(expected), "reference.png")) { return 4; }
  if (!canvas.setAttribute(image, "label", "visible", "false") || !canvas.savePng(image, "hidden.png")) { return 5; }
  print("Skia XML text passed");
  return 42;
}
