import * as canvas from "jayess:canvas";
import { print } from "jayess:console";

function hide(surface, id, path) {
  return canvas.setAttribute(surface, id, "visible", "false")
    && canvas.savePng(surface, path);
}

function main() {
  const xml = '<scene width="160" height="90" background="#fff"><group x="8" y="8"><line id="line" points="(0,0), (45,25)" outline="#236" outline-thickness="4"/><polyline id="path" points="(0,65), (20,42), (42,65)" outline="#895" outline-thickness="5"/><semiellipse id="arch" x="64" y="14" width="60" height="27" fill="#d94" outline="#864"/><pixel id="dot" x="136" y="70" fill="#024"/></group></scene>';
  const image = canvas.renderScene(xml);
  if (!canvas.savePng(image, "all.png")) { return 1; }
  if (canvas.setAttribute(image, "line", "points", "(0,0), (4,4), (8,8)")) { return 2; }
  if (!canvas.savePng(image, "rejected.png")) { return 3; }
  if (!hide(image, "line", "without-line.png")) { return 4; }
  if (!hide(image, "path", "without-path.png")) { return 5; }
  if (!hide(image, "arch", "without-arch.png")) { return 6; }
  if (!hide(image, "dot", "without-dot.png")) { return 7; }
  if (!canvas.savePng(canvas.renderScene('<scene width="160" height="90" background="#fff"/>'), "empty.png")) { return 8; }
  print("Skia XML open shapes and pixels passed");
  return 42;
}
