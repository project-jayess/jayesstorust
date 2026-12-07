import { existsSync } from "node:fs";
import { join } from "node:path";

export function findVectorFont() {
  const candidates = [
    process.env.JAYESS_TEST_FONT,
    process.env.WINDIR && join(process.env.WINDIR, "Fonts", "arial.ttf"),
    "/System/Library/Fonts/Supplemental/Arial.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    "/usr/share/fonts/truetype/liberation2/LiberationSans-Regular.ttf",
  ];
  return candidates.find((path) => path && existsSync(path));
}
