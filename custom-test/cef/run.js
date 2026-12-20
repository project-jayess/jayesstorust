import { runProbe } from "../run-probe.js";
import { stageRuntime } from "./stage-runtime.js";
import { verifyCef } from "./probe-launch.js";

const executableName = process.platform === "win32" ? "cef-demo.exe" : "cef-demo";
const verify = process.argv.includes("--verify") ? verifyCef : undefined;
await runProbe(import.meta.url, 0, {
  project: true, scratch: true, executableName, stage: stageRuntime, verify, keepBundle: true,
});
