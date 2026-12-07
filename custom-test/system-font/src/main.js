import * as font from "jayess:font";
import { argv } from "jayess:process";
import { print } from "jayess:console";

function main() {
  const small = font.createFont("custom", { A: ["1"] },
    { charWidth: 1, charHeight: 1, advance: 1, baseline: 1, lineHeight: 1 });
  font.registerFont(small);
  font.setDefaultFont("custom");
  const fallback = font.registerSystemDefaultFont("fallback", { disabled: true });
  if (font.isVectorFont(fallback) || font.getFont("fallback") !== fallback || font.defaultFont() !== small ||
      font.charWidth(fallback, "A") !== 5 || font.lineHeight(fallback) !== 8) { return 1; }

  const system = font.systemDefaultFont(null);
  const measured = font.measureText(system, "ABC");
  if (measured.width <= 0 || measured.height <= 0) { return 2; }
  for (const arg of argv()) {
    if (arg === "--require-vector" && !font.isVectorFont(system)) { return 3; }
  }
  try { font.registerSystemDefaultFont("fallback", { size: 0 }); return 4; }
  catch (message) {
    if (message !== "font.registerSystemDefaultFont: vector font size must be finite and positive" ||
        font.getFont("fallback") !== fallback) { return 5; }
  }
  print(42);
  return 42;
}
