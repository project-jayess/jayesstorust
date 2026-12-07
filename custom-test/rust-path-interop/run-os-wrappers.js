import { runProbe } from "../run-probe.js";

await runProbe(import.meta.url, 42, {
  project: true, scratch: true, entryName: "os-wrappers.js",
  executableName: process.platform === "win32" ? "os_wrappers.exe" : "os_wrappers",
});
