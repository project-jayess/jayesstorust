import * as canvas from "jayess:canvas";
import { print } from "jayess:console";

function main() {
  const xml = '<scene w="90" h="70"><rectangle id="panel" xy="(8,5)" w="42" h="56" padding="3" font-size="20" fill="#246">XX XX</rectangle></scene>';
  const reference = '<scene w="90" h="70"><rectangle xy="(8,5)" w="42" h="56" fill="#246"/><text xy="(8,5)" w="42" h="56" padding="3" font-size="20" font-color="#fff" text-align-x="center" text-align-y="middle" text-wrap="nowrap" text="XX&#10;XX"/></scene>';
  const bare = '<scene w="90" h="70"><rectangle xy="(8,5)" w="42" h="56" fill="#246"/></scene>';
  const image = canvas.renderScene(xml);
  if (!canvas.savePng(image, "wrapped.png") || !canvas.savePng(canvas.renderScene(reference), "reference.png")) { return 1; }
  if (!canvas.setAttribute(image, "panel", "text-wrap", "nowrap")) { return 2; }
  if (canvas.setAttribute(image, "panel", "text-wrap", "invalid")) { return 3; }
  if (!canvas.savePng(image, "unwrapped.png")) { return 4; }
  if (!canvas.setAttribute(image, "panel", "text", "")) { return 5; }
  if (!canvas.savePng(image, "empty.png") || !canvas.savePng(canvas.renderScene(bare), "bare.png")) { return 6; }
  print("Skia XML labels and wrapping passed");
  return 42;
}
