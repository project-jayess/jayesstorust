import * as canvas from "jayess:canvas";
import { print } from "jayess:console";

function main() {
  const red = canvas.clear(canvas.create(4, 4), { red: 255, green: 0, blue: 0, alpha: 1 });
  const blue = canvas.clear(canvas.create(4, 4), { red: 0, green: 0, blue: 255, alpha: 1 });
  if (!canvas.savePng(red, "input.png") || !canvas.savePng(blue, "second.png")) { return 1; }
  const xml = '<scene w="48" h="32"><image id="tile" src="./input.png" xy="(4,4)" w="32" h="20"/></scene>';
  const rendered = canvas.renderScene(xml);
  if (!canvas.savePng(rendered, "disk.png")) { return 2; }
  if (!canvas.savePng(blue, "input.png")) { return 3; }
  if (!canvas.setAttribute(rendered, "tile", "src", "./second.png")) { return 4; }
  if (!canvas.savePng(rendered, "changed.png")) { return 5; }
  if (!canvas.setAttribute(rendered, "tile", "src", "./input.png")) { return 6; }
  if (canvas.setAttribute(rendered, "tile", "src", "https://example.invalid/asset.png")) { return 7; }
  if (!canvas.savePng(rendered, "cached.png")) { return 8; }
  const aliased = canvas.renderScene(xml, { images: { "./input.png": red } });
  if (!canvas.savePng(aliased, "alias.png")) { return 9; }
  print("Skia XML local image decoding passed");
  return 42;
}
