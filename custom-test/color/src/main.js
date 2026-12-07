import * as color from "jayess:color";
import { print } from "jayess:console";

function main() {
  if (color.toHex(color.parse(" #aB0 ")) !== "#aabb00") { return 1; }
  if (color.toHex(color.parse("#012Fa0")) !== "#012fa0") { return 2; }
  if (color.toHex(color.parse("rgb(4, 32, 255)")) !== "#0420ff") { return 3; }
  const original = color.parse("rgba(0, 10, 20, 0.25)");
  const changed = color.withAlpha(original, 0.75);
  if (original.alpha !== 0.25 || changed.alpha !== 0.75 || changed.blue !== 20) { return 4; }
  const other = { blue: 40, alpha: 0.75, green: 30, red: 255 };
  const mixed = color.mix(original, other, 0.5);
  if (color.toHex(mixed) !== "#80141e" || mixed.alpha !== 0.5) { return 5; }
  if (color.toHex(color.lighten(color.rgb(0, 0, 0), 0.5)) !== "#808080") { return 6; }
  const dark = color.darken(color.rgba(255, 255, 255, 0.25), 0.5);
  if (color.toHex(dark) !== "#808080" || dark.alpha !== 0.25) { return 7; }
  try { color.parse("#é00"); return 8; } catch (message) {}
  try { color.parse("rgb(0, 0, 0, 1)"); return 9; } catch (message) {}
  try { color.rgb(0.5, 0, 0); return 10; } catch (message) {}
  try { color.mix(original, other, 2); return 11; } catch (message) {}
  print(42);
  return 42;
}
