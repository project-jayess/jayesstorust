import { runProbe } from "../run-probe.js";

await runProbe(import.meta.url, 42, {
  project: true, scratch: true, entryName: "borrowed.js",
  executableName: process.platform === "win32" ? "borrowed_paths.exe" : "borrowed_paths",
});
