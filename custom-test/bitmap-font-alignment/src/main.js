import { create, getPixel } from "jayess:canvas";
import { rgba } from "jayess:color";
import { print } from "jayess:console";
import { createFont, drawText, drawTextAligned } from "jayess:font";

function red(surface, x, y) {
  const pixel = getPixel(surface, x, y);
  return pixel?.red ?? -1;
}

function main() {
  const font = createFont("dot", { A: ["1"] }, { charWidth: 1, charHeight: 1, advance: 2, baseline: 1, lineHeight: 2 });
  const surface = create(12, 10);
  const ink = rgba(42, 0, 0, 1);
  const bounds = { x: 2, y: 2, width: 8, height: 6 };
  if (drawTextAligned(surface, font, "AA\nA", bounds, ink, { align: "right", verticalAlign: "bottom" }) !== surface) { return 1; }
  if (red(surface, 6, 4) !== 42 || red(surface, 8, 4) !== 42 ||
      red(surface, 8, 6) !== 42 || red(surface, 6, 6) !== 0) { return 2; }

  drawTextAligned(surface, font, "AA", { x: 1, y: 1, width: 1, height: 1 }, ink);
  if (red(surface, 1, 1) !== 42 || red(surface, 3, 1) !== 0) { return 3; }
  drawText(surface, font, "A", 3, 1, ink);
  if (red(surface, 3, 1) !== 42) { return 4; }
  try { drawTextAligned(surface, font, "A", bounds, ink, { align: "unknown" }); return 5; }
  catch (message) {
    if (message !== "font.drawTextAligned: align must be left, center, or right") { return 6; }
  }
  print(42);
  return 42;
}
