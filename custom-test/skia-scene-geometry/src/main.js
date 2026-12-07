import * as canvas from "jayess:canvas";
import { print } from "jayess:console";

function main() {
  const xml = '<scene w="90" h="60" width="5"><group x="40" xy="(8,9)"><ellipse id="dots" xy="(1,2)" width="4" w="12" h="9" points="(0,0), (20,0), (40,12)" fill="#4a8"/></group></scene>';
  const equivalent = '<scene width="90" height="60"><ellipse x="9" y="11" width="12" height="9" fill="#4a8"/><ellipse x="29" y="11" width="12" height="9" fill="#4a8"/><ellipse x="49" y="23" width="12" height="9" fill="#4a8"/></scene>';
  const updated = '<scene width="90" height="60"><ellipse x="15" y="14" width="12" height="9" fill="#4a8"/></scene>';
  const image = canvas.renderScene(xml);
  if (canvas.width(image) !== 90 || canvas.height(image) !== 60) { return 1; }
  if (!canvas.savePng(image, "aliases.png") || !canvas.savePng(canvas.renderScene(equivalent), "explicit.png")) { return 2; }
  if (!canvas.setAttribute(image, "dots", "points", "(6,3)")) { return 3; }
  if (canvas.setAttribute(image, "dots", "xy", "(1,2), (3,4)")) { return 4; }
  if (!canvas.savePng(image, "updated.png") || !canvas.savePng(canvas.renderScene(updated), "reference.png")) { return 5; }
  print("Skia geometry aliases and repeated anchors passed");
  return 42;
}
