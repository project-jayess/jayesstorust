import { runProbe } from "../run-probe.js";

await runProbe(import.meta.url, 42, {
  project: true, scratch: true, entryName: "result.js",
  executableName: process.platform === "win32" ? "result.exe" : "result",
});
