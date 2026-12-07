import * as canvas from "jayess:canvas";
import * as font from "jayess:font";
import { rgba } from "jayess:color";
import { print } from "jayess:console";

function red(surface, x, y) {
  const pixel = canvas.getPixel(surface, x, y);
  return pixel?.red ?? -1;
}

function main() {
  const dot = font.createFont("dot", { A: ["1"] }, { charWidth: 1, charHeight: 1, advance: 2, baseline: 1, lineHeight: 2 });
  font.registerFont(dot);
  const surface = canvas.create(8, 8);
  const measured = canvas.measureText(surface, "AA", { fontFamily: "dot" });
  const explicit = canvas.measureText(surface, "AA", { font: dot, fontFamily: "unknown" });
  const fallback = canvas.measureText(surface, "AA", null);
  if (measured.width !== 4 || explicit.width !== 4 || fallback.width !== 12) { return 1; }
  const ink = rgba(42, 0, 0, 1);
  if (canvas.text(surface, "A", 5, 1, { font: dot, color: ink }) !== surface || red(surface, 5, 1) !== 42) { return 2; }
  canvas.drawTextBox(surface, "AAA", { x: 1, y: 2, width: 4, height: 4 },
    { color: ink, fontFamily: "dot", horizontal: "right" });
  if (red(surface, 1, 2) !== 42 || red(surface, 3, 2) !== 42 ||
      red(surface, 3, 4) !== 42 || red(surface, 1, 4) !== 0) { return 3; }
  canvas.text(surface, "A", 7, 7, { fontFamily: "dot" });
  const black = canvas.getPixel(surface, 7, 7);
  if (black === null || black.red !== 0 || black.alpha !== 1) { return 4; }
  print(42);
  return 42;
}
