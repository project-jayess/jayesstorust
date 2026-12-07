import { runProbe } from "../run-probe.js";

await runProbe(import.meta.url, 42, {
  project: true, scratch: true, entryName: "tuple-arguments.js",
  executableName: process.platform === "win32" ? "tuple-arguments.exe" : "tuple-arguments",
});
