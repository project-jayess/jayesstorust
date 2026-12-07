import { runProbe } from "../run-probe.js";

await runProbe(import.meta.url, 42, {
  project: true, scratch: true, entryName: "wrappers.js",
  executableName: process.platform === "win32" ? "fixed_wrappers.exe" : "fixed_wrappers",
});
