import { runProbe } from "../run-probe.js";

await runProbe(import.meta.url, 42, {
  project: true, scratch: true, entryName: "wrappers.js",
  executableName: process.platform === "win32" ? "path_wrappers.exe" : "path_wrappers",
});
