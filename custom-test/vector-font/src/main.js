import { create, getPixel } from "jayess:canvas";
import { rgba } from "jayess:color";
import { print } from "jayess:console";
import { drawTextAligned, getFont, loadFont, measureGlyph, measureText } from "jayess:font";
import { argv } from "jayess:process";

function main() {
  var path = "";
  for (const arg of argv()) { path = arg; }
  const font = loadFont("vector", path, { size: 24 });
  const small = loadFont("small", path, { size: 12 });
  const glyph = measureGlyph(font, "A");
  const measured = measureText(font, "AA");
  const smaller = measureText(small, "AA");
  if (getFont("vector") !== font || glyph.missing || glyph.width <= 0 ||
      measured.width <= smaller.width || measured.height <= smaller.height) { return 1; }
  const surface = create(64, 36);
  drawTextAligned(surface, font, "AA", { x: 0, y: 0, width: 64, height: 36 },
    rgba(255, 0, 0, 1), { align: "center", verticalAlign: "middle" });
  var ink = false;
  for (var y = 0; y < 36; y++) {
    for (var x = 0; x < 64; x++) {
      const pixel = getPixel(surface, x, y);
      if (pixel !== null && pixel.alpha > 0) { ink = true; }
    }
  }
  if (!ink) { return 2; }
  try { loadFont("vector", path, { size: 0 }); return 3; }
  catch (message) {
    if (getFont("vector") !== font) { return 4; }
  }
  print(42);
  return 42;
}
