import { runProbe } from "../run-probe.js";

await runProbe(import.meta.url, 42, {
  project: true, scratch: true, entryName: "fixed-arrays.js",
  executableName: process.platform === "win32" ? "fixed_paths.exe" : "fixed_paths",
});
