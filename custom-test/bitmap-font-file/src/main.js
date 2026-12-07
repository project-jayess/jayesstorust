import { create, getPixel } from "jayess:canvas";
import { rgba } from "jayess:color";
import { print } from "jayess:console";
import { drawText, getFont, loadFont, measureText } from "jayess:font";
import { writeTextSync } from "jayess:fs";
import { includes } from "jayess:string";

function main() {
  writeTextSync("glyphs.json", '{"charWidth":2,"charHeight":1,"advance":3,"baseline":1,"lineHeight":2,"glyphs":{"A":["10"],"?":["01"]}}');
  const font = loadFont("demo", "glyphs.json");
  const size = measureText(font, "Aé");
  if (getFont("demo") !== font || size.width !== 6 || size.height !== 2) { return 1; }
  const surface = create(6, 2);
  drawText(surface, font, "Aé", 0, 0, rgba(42, 0, 0, 1));
  const letter = getPixel(surface, 0, 0);
  const fallback = getPixel(surface, 4, 0);
  if (letter?.red !== 42 || fallback?.red !== 42) { return 2; }

  writeTextSync("invalid.json", '{"charWidth":1}');
  try { loadFont("demo", "invalid.json"); return 3; }
  catch (message) {
    if (!includes(message, "expected numeric metric 'charHeight'") || getFont("demo") !== font) { return 4; }
  }
  print(42);
  return 42;
}
