import { createFont, drawText, fontMetrics, lineHeight, measureText } from "jayess:font";
import { create, getPixel } from "jayess:canvas";
import { rgba } from "jayess:color";
import { print } from "jayess:console";

function main() {
  const glyphs = { A: ["10", "01"], "?": ["01", "10"] };
  const metrics = { charWidth: 2, charHeight: 2, advance: 3, baseline: 1, lineHeight: 3 };
  const font = createFont("sample", glyphs, metrics);
  const measured = measureText(font, "Aé\nA");
  const shape = fontMetrics(font);
  if (measured.width !== 6 || measured.height !== 6 || shape.baseline !== 1 || lineHeight(font) !== 3) { return 1; }
  const surface = create(6, 6);
  if (drawText(surface, font, "Aé\nA", 0, 0, rgba(42, 0, 0, 1)) !== surface) { return 2; }
  const letter = getPixel(surface, 0, 0);
  const blank = getPixel(surface, 1, 0);
  const fallback = getPixel(surface, 4, 0);
  const nextLine = getPixel(surface, 0, 3);
  if (letter === null || blank === null || fallback === null || nextLine === null) { return 3; }
  if (letter.red !== 42 || blank.alpha !== 0 || fallback.red !== 42 || nextLine.red !== 42) { return 4; }
  try { createFont("bad", { A: ["x"] }, metrics); return 5; }
  catch (message) {
    if (message !== "font.createFont: glyph rows must match the declared size and contain only 0 or 1") { return 6; }
  }
  print(letter.red);
  return 42;
}
