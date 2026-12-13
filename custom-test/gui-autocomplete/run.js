import { mkdirSync, mkdtempSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { runProbe } from "../run-probe.js";
import { stageGuiProbe } from "../gui-controls/stage.js";

const temporary = fileURLToPath(new URL("../../temp/", import.meta.url));
mkdirSync(temporary, { recursive: true });
const root = mkdtempSync(join(temporary, "gui-autocomplete-"));
const entry = stageGuiProbe(root, new URL("src/", import.meta.url));
const suffix = process.platform === "win32" ? ".exe" : "";
await runProbe(import.meta.url, 42, {
  entry, project: true, scratch: true,
  executableName: "gui_autocomplete" + suffix,
});
