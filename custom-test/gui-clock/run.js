import { cpSync, mkdirSync, mkdtempSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { runProbe } from "../run-probe.js";
import { stageControls } from "../gui-controls/stage.js";

const temporary = fileURLToPath(new URL("../../temp/", import.meta.url));
mkdirSync(temporary, { recursive: true });
const root = mkdtempSync(join(temporary, "gui-clock-"));
const source = join(root, "src");
cpSync(new URL("src/", import.meta.url), source, { recursive: true });
stageControls(root);
const desktop = process.argv.includes("--desktop");
const suffix = process.platform === "win32" ? ".exe" : "";
await runProbe(import.meta.url, 42, {
  entry: join(source, desktop ? "desktop.js" : "main.js"),
  project: true,
  scratch: true,
  args: desktop ? ["--smoke"] : [],
  executableName: (desktop ? "gui_clock_desktop" : "gui_clock") + suffix,
});
