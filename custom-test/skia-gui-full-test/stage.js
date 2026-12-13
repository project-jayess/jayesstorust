import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import { stageGuiProbe } from "../gui-controls/stage.js";
import { findVectorFont } from "../vector-font/fixture.js";

export function stageWorkbench(directory) {
  const font = findVectorFont();
  if (!font) throw new Error("Set JAYESS_TEST_FONT to a TTF or OTF font");
  const entry = stageGuiProbe(directory, new URL("src/", import.meta.url), [
    new URL("../gui-gallery/src/scale-input.js", import.meta.url),
  ]);
  const asset = "fixture" + extname(font).toLowerCase();
  copyFileSync(font, join(dirname(entry), asset));
  writeFileSync(entry, readFileSync(entry, "utf8").replaceAll("fixture.ttf", asset));
  return entry;
}
