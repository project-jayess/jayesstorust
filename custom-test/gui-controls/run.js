import { cpSync, mkdtempSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { runProbe } from "../run-probe.js";
import { stageControls } from "./stage.js";

const temporary = fileURLToPath(new URL("../../temp/", import.meta.url));
mkdirSync(temporary, { recursive: true });
const root = mkdtempSync(join(temporary, "gui-controls-"));
const sources = join(root, "src");
cpSync(new URL("src/", import.meta.url), sources, { recursive: true });
stageControls(root);
const fields = process.argv.includes("--fields");
const desktop = process.argv.includes("--desktop");
const slider = process.argv.includes("--sliders");
const motion = process.argv.includes("--motion");
const probe = desktop ? "desktop" : fields ? "fields" : slider ? "sliders" : motion ? "motion" : "main";
const entry = join(sources, probe + ".js");
const suffix = process.platform === "win32" ? ".exe" : "";
await runProbe(import.meta.url, 42, { entry, project: true, scratch: true,
  args: desktop ? ["--smoke"] : [],
  executableName: (probe === "main" ? "gui_controls" : "gui_" + probe) + suffix });
