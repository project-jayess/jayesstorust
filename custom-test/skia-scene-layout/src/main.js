import * as canvas from "jayess:canvas";
import { print } from "jayess:console";

function main() {
  const xml = '<scene w="96" h="64" layout="row" padding="5" gap="4"><rectangle id="lead" w="12" h="10" fill="#f00"/><group w="25" h="32" layout="column" padding="2" gap="3"><rectangle x="90" w="8" h="6" fill="#0f0"/><rectangle w="7" h="8" fill="#00f"/><pixel position="absolute" xy="(18,0)" fill="#444"/><pixel position="fixed" xy="(90,59)" fill="#222"/></group></scene>';
  const expected = '<scene w="96" h="64"><rectangle xy="(5,5)" w="12" h="10" fill="#f00"/><rectangle xy="(23,7)" w="8" h="6" fill="#0f0"/><rectangle xy="(23,16)" w="7" h="8" fill="#00f"/><pixel xy="(41,7)" fill="#444"/><pixel xy="(90,59)" fill="#222"/></scene>';
  const reflow = '<scene w="96" h="64"><rectangle xy="(7,7)" w="8" h="6" fill="#0f0"/><rectangle xy="(7,16)" w="7" h="8" fill="#00f"/><pixel xy="(25,7)" fill="#444"/><pixel xy="(90,59)" fill="#222"/></scene>';
  const image = canvas.renderScene(xml);
  if (!canvas.savePng(image, "layout.png") || !canvas.savePng(canvas.renderScene(expected), "explicit.png")) { return 1; }
  if (!canvas.setAttribute(image, "lead", "visible", "false")) { return 2; }
  if (canvas.setAttribute(image, "lead", "position", "invalid")) { return 3; }
  if (!canvas.savePng(image, "reflow.png") || !canvas.savePng(canvas.renderScene(reflow), "reference.png")) { return 4; }
  print("Skia XML row and column layout passed");
  return 42;
}
