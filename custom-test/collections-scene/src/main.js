import * as canvas from "jayess:canvas";
import * as map from "jayess:collections/map";
import * as set from "jayess:collections/set";
import { print } from "jayess:console";

function main() {
  const xml = '<scene w="2" h="2"><rectangle w="2" h="2" fill="#2a0000"/></scene>';
  const scene = canvas.parseScene(xml);
  const other = canvas.parseScene(xml);
  const registry = map.fromEntries([[scene, "panel"], ["panel", scene]]);
  const panel = map.get(registry, "panel");
  if (!canvas.isScene(panel) || panel !== scene || map.has(registry, other)) { return 1; }
  const scenes = set.fromValues([panel, scene, other]);
  if (set.size(scenes) !== 2 || !set.deleteValue(scenes, panel) || !set.has(scenes, other)) { return 2; }
  if (map.get(registry, panel) !== "panel" || canvas.isScene(map.get(registry, panel))) { return 3; }
  const surface = canvas.drawScene(canvas.create(2, 2), panel);
  const pixel = canvas.getPixel(surface, 0, 0);
  if (pixel === null || pixel.red !== 42) { return 4; }
  print(pixel.red);
  return 42;
}
