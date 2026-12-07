import * as canvas from "jayess:canvas";
import { print } from "jayess:console";

function main() {
  const red = canvas.clear(canvas.create(4, 4), { red: 255, green: 0, blue: 0, alpha: 1 });
  const blue = canvas.clear(canvas.create(4, 4), { red: 0, green: 0, blue: 255, alpha: 1 });
  const options = { images: { first: red, second: blue } };
  const scene = canvas.parseScene('<scene w="72" h="56"><image id="tile" src="first" xy="(8,12)" w="48" h="24"/></scene>', options);
  canvas.clear(red, { red: 0, green: 255, blue: 0, alpha: 1 });
  const out = canvas.drawScene(canvas.create(72, 56), scene);
  const expected = canvas.renderScene('<scene w="72" h="56"><rectangle xy="(8,12)" w="48" h="24" fill="#f00"/></scene>');
  if (!canvas.savePng(out, "snapshot.png") || !canvas.savePng(expected, "red-reference.png")) { return 1; }
  if (!canvas.setAttribute(out, "tile", "src", "second")) { return 2; }
  if (canvas.setAttribute(out, "tile", "src", "missing")) { return 3; }
  const reference = canvas.renderScene('<scene w="72" h="56"><image id="second" xy="(8,12)" w="48" h="24"/></scene>', options);
  if (!canvas.savePng(out, "updated.png") || !canvas.savePng(reference, "blue-reference.png")) { return 4; }
  print("Skia XML image snapshots passed");
  return 42;
}
