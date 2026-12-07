import { charWidth, createFont, measureGlyph } from "jayess:font";
import { print } from "jayess:console";

function main() {
  const metrics = { charWidth: 2, charHeight: 1, advance: 3, baseline: 1, lineHeight: 2 };
  const font = createFont("sample", { "é": ["01"], "?": ["10"] }, metrics);
  const present = measureGlyph(font, "é");
  if (present.missing || present.width !== 2 || present.height !== 1 || present.advance !== 3) { return 1; }
  const fallback = measureGlyph(font, "🐈");
  if (!fallback.missing || fallback.width !== 2 || charWidth(font, "🐈") !== 2) { return 2; }
  const newline = measureGlyph(font, "\n");
  if (newline.missing || newline.width !== 0 || newline.height !== 2 || newline.advance !== 0) { return 3; }
  const sparse = createFont("sparse", { A: ["10"] }, metrics);
  const absent = measureGlyph(sparse, "B");
  if (!absent.missing || absent.width !== 0 || absent.height !== 0 || absent.advance !== 3) { return 4; }
  if (charWidth(null, "A") !== 5) { return 5; }
  try { charWidth(font, "AB"); return 6; }
  catch (message) {
    if (message !== "font.charWidth: expected exactly one Unicode character") { return 7; }
  }
  print(42);
  return 42;
}
