import { runProbe } from "../run-probe.js";

await runProbe(import.meta.url, 42, {
  project: true, scratch: true, entryName: "ranges.js",
  executableName: process.platform === "win32" ? "iterator_ranges.exe" : "iterator_ranges",
});
