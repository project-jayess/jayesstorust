import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";
import { stageControls } from "../gui-controls/stage.js";

export function stageTheme(root, font) {
  stageControls(root);
  const asset = "fixture" + extname(font).toLowerCase();
  copyFileSync(font, join(root, asset));
  const text = readFileSync(new URL("src/main.js", import.meta.url), "utf8");
  const entry = join(root, "theme.js");
  writeFileSync(entry, text.replaceAll("fixture.ttf", asset));
  return entry;
}
