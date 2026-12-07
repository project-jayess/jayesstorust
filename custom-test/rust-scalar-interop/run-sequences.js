import { runProbe } from "../run-probe.js";

await runProbe(import.meta.url, 42, {
  project: true, scratch: true, entryName: "sequences.js",
  executableName: process.platform === "win32" ? "sequences.exe" : "sequences",
});
