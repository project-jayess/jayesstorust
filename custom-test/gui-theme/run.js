import { mkdirSync, mkdtempSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { runProbe } from "../run-probe.js";
import { findVectorFont } from "../vector-font/fixture.js";
import { stageTheme } from "./stage.js";

const font = process.argv[2] ?? findVectorFont();
if (!font) throw new Error("Pass a path to a TTF or OTF font");
const temporary = fileURLToPath(new URL("../../temp/", import.meta.url));
mkdirSync(temporary, { recursive: true });
const root = mkdtempSync(join(temporary, "gui-theme-"));
const entry = stageTheme(root, font);
const suffix = process.platform === "win32" ? ".exe" : "";
await runProbe(import.meta.url, 42, { entry, project: true, scratch: true, executableName: "gui_theme" + suffix });
