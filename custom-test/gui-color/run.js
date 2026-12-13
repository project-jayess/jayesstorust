import { mkdirSync, mkdtempSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { runProbe } from "../run-probe.js";
import { stageColorPicker } from "./stage.js";

const temporary = fileURLToPath(new URL("../../temp/", import.meta.url));
mkdirSync(temporary, { recursive: true });
const root = mkdtempSync(join(temporary, "gui-color-"));
const entry = stageColorPicker(root);
const suffix = process.platform === "win32" ? ".exe" : "";
await runProbe(import.meta.url, 42, { entry, project: true, scratch: true, executableName: "gui_color" + suffix });
