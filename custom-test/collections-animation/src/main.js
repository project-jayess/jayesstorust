import * as map from "jayess:collections/map";
import * as set from "jayess:collections/set";
import * as canvas from "jayess:canvas";
import { isAnimation, loadAnimation } from "jayess:image";
import { print } from "jayess:console";

function main() {
  const clip = loadAnimation("frames.gif");
  const separate = loadAnimation("frames.gif");
  const registry = map.fromEntries([["clip", clip], [clip, "animated"]]);
  const saved = map.get(registry, "clip");
  if (!isAnimation(saved) || saved !== clip || map.has(registry, separate)) { return 1; }
  if (map.get(registry, saved) !== "animated" || set.size(set.fromValues([clip, saved, separate])) !== 2) { return 2; }

  const xml = '<scene w="2" h="2"><image src="clip" autoplay="true" w="2" h="2"/></scene>';
  const surface = canvas.renderScene(xml, { images: { clip: saved } });
  const before = canvas.getPixel(surface, 0, 0);
  if (!canvas.tickAnimations(surface, 100)) { return 3; }
  const after = canvas.getPixel(surface, 0, 0);
  if (before === null || after === null || before.red !== 255 || after.blue !== 255) { return 4; }
  print(42);
  return 42;
}
