import * as canvas from "jayess:canvas";
import { print } from "jayess:console";

function main() {
  const xml = '<scene w="100" h="60"><group id="row" w="100" h="60" layout="row" padding="5" gap="4" align="center" justify="space-between"><rectangle id="left" w="20" h="10" fill="#c45"/><rectangle w="10" h="20" fill="#4a7"/><pixel position="absolute" xy="(1,1)" fill="#123"/></group></scene>';
  const between = '<scene w="100" h="60"><rectangle xy="(5,25)" w="20" h="10" fill="#c45"/><rectangle xy="(85,20)" w="10" h="20" fill="#4a7"/><pixel xy="(6,6)" fill="#123"/></scene>';
  const centered = '<scene w="100" h="60"><rectangle xy="(45,20)" w="10" h="20" fill="#4a7"/><pixel xy="(6,6)" fill="#123"/></scene>';
  const image = canvas.renderScene(xml);
  if (!canvas.savePng(image, "between.png") || !canvas.savePng(canvas.renderScene(between), "between-reference.png")) { return 1; }
  if (!canvas.setAttribute(image, "left", "visible", "false")) { return 2; }
  if (!canvas.setAttribute(image, "row", "justify", "space-around")) { return 3; }
  if (canvas.setAttribute(image, "row", "align", "space-between")) { return 4; }
  if (!canvas.savePng(image, "centered.png") || !canvas.savePng(canvas.renderScene(centered), "centered-reference.png")) { return 5; }
  print("Skia XML layout alignment passed");
  return 42;
}
