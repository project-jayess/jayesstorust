import * as canvas from "jayess:canvas";
import { print } from "jayess:console";

function main() {
  const responsive = '<scene w="120" h="80" padding="10"><group id="box" w="50%" h="100%" padding="5" gap="3" layout="row"><rectangle id="lead" w="50%" min-width="60%" h="100%" max-height="40%" fill="#080"/><ellipse w="20%" h="20%" fill="#808"/><rectangle position="fixed" xy="(90,60)" w="10%" h="10%" fill="#222"/></group></scene>';
  const initial = '<scene w="120" h="80"><rectangle xy="(15,15)" w="24" h="20" fill="#080"/><ellipse xy="(42,15)" w="8" h="10" fill="#808"/><rectangle xy="(90,60)" w="12" h="8" fill="#222"/></scene>';
  const expanded = '<scene w="120" h="80"><rectangle xy="(15,15)" w="36" h="20" fill="#080"/><ellipse xy="(54,15)" w="12" h="10" fill="#808"/><rectangle xy="(90,60)" w="12" h="8" fill="#222"/></scene>';
  const image = canvas.renderScene(responsive);
  if (!canvas.savePng(image, "initial.png") || !canvas.savePng(canvas.renderScene(initial), "initial-reference.png")) { return 1; }
  if (!canvas.setAttribute(image, "box", "w", "70%")) { return 2; }
  if (canvas.setAttribute(image, "lead", "max-height", "-20%")) { return 3; }
  if (!canvas.savePng(image, "expanded.png") || !canvas.savePng(canvas.renderScene(expanded), "expanded-reference.png")) { return 4; }
  print("Skia XML responsive layout passed");
  return 42;
}
