import * as canvas from "jayess:canvas";
import { print } from "jayess:console";
import { createFont, registerFont, setDefaultFont } from "jayess:font";

function red(surface, x, y) {
  const pixel = canvas.getPixel(surface, x, y);
  return pixel?.red ?? -1;
}

function main() {
  const dot = createFont("scene-dot", { A: ["10"], B: ["01"] },
    { charWidth: 2, charHeight: 1, advance: 3, baseline: 1, lineHeight: 2 });
  registerFont(dot);
  setDefaultFont("scene-dot");
  const scene = canvas.renderScene(
    '<scene w="10" h="8"><text id="title" x="2" y="1" w="6" h="3" font-family="scene-dot" font-size="2" font-color="#2a0000">A</text><rectangle x="1" y="5" w="4" h="2" fill="#000" text-align-x="left" text-align-y="top" font-family="jayess-probe-missing-family" font-color="#2a0000">B</rectangle></scene>');
  if (red(scene, 2, 1) !== 42 || red(scene, 3, 2) !== 42 || red(scene, 4, 1) !== 0) { return 1; }
  if (red(scene, 1, 5) !== 0 || red(scene, 2, 5) !== 42) { return 2; }
  if (!canvas.setAttribute(scene, "title", "text", "B")) { return 3; }
  if (red(scene, 2, 1) !== 0 || red(scene, 4, 1) !== 42) { return 4; }
  print(42);
  return 42;
}
