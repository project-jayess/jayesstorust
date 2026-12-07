import { create, getPixel } from "jayess:canvas";
import { rgba } from "jayess:color";
import { print } from "jayess:console";
import { drawText, getFont, packFont, registerFont } from "jayess:font";
import { existsSync } from "jayess:fs";

function main() {
  if (existsSync("glyphs.json")) { return 1; }
  const font = packFont("./glyphs.json", { name: "packed" });
  if (font === getFont("packed")) { return 2; }
  registerFont(font);
  if (getFont("packed") !== font) { return 3; }
  const surface = create(6, 2);
  drawText(surface, font, "Aé", 0, 0, rgba(42, 0, 0, 1));
  const fallback = getPixel(surface, 4, 0);
  if (fallback?.red !== 42) { return 4; }
  print(42);
  return 42;
}
