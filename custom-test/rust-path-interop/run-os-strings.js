import { runProbe } from "../run-probe.js";

await runProbe(import.meta.url, 42, {
  project: true, scratch: true, entryName: "os-strings.js",
  executableName: process.platform === "win32" ? "os_strings.exe" : "os_strings",
});
