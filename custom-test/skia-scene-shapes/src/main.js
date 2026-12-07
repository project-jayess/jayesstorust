import * as canvas from "jayess:canvas";
import { print } from "jayess:console";

function main() {
  const xml = '<scene width="144" height="72"><capsule id="pill" x="8" y="12" width="44" height="24" fill="#de5" outline="#135" outline-thickness="5"/><triangle id="triangle" x="62" y="4" width="52" height="52" fill="#acd"/><group x="88" y="25"><polygon id="leaf" points="(0,12), (15,-5), (33,8), (14,23)" fill="#4b6" outline="#124" outline-thickness="9"/></group></scene>';
  const image = canvas.renderScene(xml);
  const full = canvas.renderScene(xml);
  if (!canvas.savePng(image, "original.png")) { return 1; }
  if (!canvas.setAttribute(image, "pill", "visible", "false") || !canvas.savePng(image, "without-capsule.png")) { return 2; }
  if (!canvas.setAttribute(image, "pill", "visible", "true")) { return 3; }
  if (!canvas.setAttribute(image, "triangle", "visible", "false") || !canvas.savePng(image, "without-triangle.png")) { return 4; }
  if (!canvas.setAttribute(image, "triangle", "visible", "true")) { return 5; }
  if (canvas.setAttribute(image, "leaf", "points", "(0,0), (1,1),")) { return 6; }
  if (!canvas.savePng(image, "rejected.png")) { return 7; }
  canvas.clear(full, { red: 0, green: 0, blue: 0, alpha: 0 });
  const changes = { points: "(-12.5,8), (4,-14), (27,5), (12,25.5)", "outline-thickness": "13" };
  if (!canvas.setAttributes(image, "leaf", changes) || !canvas.setAttributes(full, "leaf", changes)) { return 8; }
  if (!canvas.savePng(image, "updated.png") || !canvas.savePng(full, "full.png")) { return 9; }
  print("Skia scene shapes passed");
  return 42;
}
