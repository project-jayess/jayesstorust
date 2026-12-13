import { mkdirSync, mkdtempSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { runProbe } from "../run-probe.js";
import { findVectorFont } from "../vector-font/fixture.js";
import { stageGallery } from "./stage.js";

const font = process.argv[2] ?? findVectorFont();
if (!font) throw new Error("Pass a path to a TTF or OTF font");
const temporary = fileURLToPath(new URL("../../temp/", import.meta.url));
mkdirSync(temporary, { recursive: true });
const root = mkdtempSync(join(temporary, "gui-gallery-"));
const entry = stageGallery(root, font);
const suffix = process.platform === "win32" ? ".exe" : "";
await runProbe(import.meta.url, 42, {
  entry, project: true, scratch: true, args: ["--smoke"], executableName: "gui_gallery" + suffix,
});
