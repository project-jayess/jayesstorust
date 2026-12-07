import * as canvas from "jayess:canvas";
import { print } from "jayess:console";

function main() {
  const xml = '<scene w="120" h="65"><group id="row" w="100" h="50" layout="row" gap="4" align="stretch"><rectangle w="12" basis="20%" h="12" grow="1" shrink="1" max-width="30" min-width="18" fill="#ca4"/><group w="20" h="10" grow="1" shrink="1" max-height="30"><rectangle w="100%" h="100%" fill="#36a"/></group></group></scene>';
  const wide = '<scene w="120" h="65"><rectangle w="30" h="50" fill="#ca4"/><rectangle x="34" w="66" h="30" fill="#36a"/></scene>';
  const narrow = '<scene w="120" h="65"><rectangle w="18" h="50" fill="#ca4"/><rectangle x="22" w="8" h="30" fill="#36a"/></scene>';
  const image = canvas.renderScene(xml);
  if (!canvas.savePng(image, "wide.png") || !canvas.savePng(canvas.renderScene(wide), "wide-reference.png")) { return 1; }
  if (!canvas.setAttribute(image, "row", "w", "30")) { return 2; }
  if (!canvas.savePng(image, "narrow.png") || !canvas.savePng(canvas.renderScene(narrow), "narrow-reference.png")) { return 3; }
  print("Skia XML flex growth, shrink, and stretch passed");
  return 42;
}
