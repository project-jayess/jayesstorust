import { runProbe } from "../run-probe.js";

await runProbe(import.meta.url, 42, {
  project: true, scratch: true, entryName: "iterators.js",
  executableName: process.platform === "win32" ? "path_iterators.exe" : "path_iterators",
});
