import { runProbe } from "../run-probe.js";

await runProbe(import.meta.url, 42, {
  project: true, scratch: true, entryName: "optional-tuple-arguments.js",
  executableName: process.platform === "win32" ? "optional-tuple-arguments.exe" : "optional-tuple-arguments",
});
