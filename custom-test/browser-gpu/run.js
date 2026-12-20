import { runProbe } from "../run-probe.js";
import { stageRuntime } from "../cef/stage-runtime.js";

const cef = process.argv.includes("--cef");
const backend = cef ? "cef" : "webgui";
const extension = process.platform === "win32" ? ".exe" : "";
await runProbe(import.meta.url, 0, {
  project: true,
  scratch: true,
  entryName: `${backend}.js`,
  executableName: `browser-gpu-${backend}${extension}`,
  args: process.argv.includes("--verify") ? ["--verify"] : [],
  ...(cef && { stage: stageRuntime }),
});
