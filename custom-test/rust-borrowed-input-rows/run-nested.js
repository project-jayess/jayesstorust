import { runProbe } from "../run-probe.js";

await runProbe(import.meta.url, 42, {
  entryName: "nested.js",
  executableName: process.platform === "win32" ? "nested.exe" : "nested",
  project: true,
  scratch: true,
});
