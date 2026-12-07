import * as font from "jayess:font";
import { create, getPixel } from "jayess:canvas";
import { rgba } from "jayess:color";
import { print } from "jayess:console";

function main() {
  const bundled = font.defaultFont();
  const initial = font.fontMetrics(null);
  if (initial.charWidth !== 5 || initial.charHeight !== 7 || font.getFont("missing") !== bundled) { return 1; }
  const surface = create(6, 8);
  font.drawText(surface, null, "a", 0, 0, rgba(42, 0, 0, 1));
  const pixel = getPixel(surface, 1, 0);
  if (pixel === null || pixel.red !== 42) { return 2; }

  const custom = font.createFont("tiny", { A: ["1"] },
    { charWidth: 1, charHeight: 1, advance: 2, baseline: 1, lineHeight: 2 });
  font.registerFont(custom);
  font.setDefaultFont("tiny");
  if (font.defaultFont() !== custom || font.getFont("tiny") !== custom || font.getFont("missing") !== custom) { return 3; }
  const size = font.measureText(null, "AA");
  if (size.width !== 4 || size.height !== 2 || font.lineHeight(bundled) !== 8) { return 4; }
  try { font.setDefaultFont("missing"); return 5; }
  catch (message) {
    if (message !== "font.setDefaultFont: unknown font 'missing'" || font.defaultFont() !== custom) { return 6; }
  }
  print(42);
  return 42;
}
