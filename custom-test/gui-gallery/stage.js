import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import { stageGuiProbe } from "../gui-controls/stage.js";

export function stageGallery(root, font) {
  const entry = stageGuiProbe(root, new URL("src/", import.meta.url));
  const asset = "fixture" + extname(font).toLowerCase();
  copyFileSync(font, join(dirname(entry), asset));
  writeFileSync(entry, readFileSync(entry, "utf8").replaceAll("fixture.ttf", asset));
  return entry;
}
