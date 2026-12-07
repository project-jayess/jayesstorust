import { runProbe } from "../run-probe.js";

await runProbe(import.meta.url, 42, {
  project: true, scratch: true, entryName: "optional.js",
  executableName: process.platform === "win32" ? "optional.exe" : "optional",
});
