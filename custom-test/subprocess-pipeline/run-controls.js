import { mkdirSync, mkdtempSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { runProbe } from "../run-probe.js";

const scratch = new URL("../../temp/", import.meta.url);
mkdirSync(scratch, { recursive: true });
const cwd = mkdtempSync(fileURLToPath(new URL("subprocess-pipeline-controls-", scratch)));
await runProbe(import.meta.url, 42, {
  entryName: "controls.js",
  executableName: process.platform === "win32" ? "pipeline-controls.exe" : "pipeline-controls",
  project: true,
  scratch: true,
  cwd,
});
