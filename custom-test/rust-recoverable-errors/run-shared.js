import { runProbe } from "../run-probe.js";

await runProbe(import.meta.url, 42, {
  project: true,
  scratch: true,
  entryName: "shared.js",
  executableName: process.platform === "win32" ? "shared_errors.exe" : "shared_errors",
});
