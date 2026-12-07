import { runProbe } from "../run-probe.js";

await runProbe(import.meta.url, 42, {
  project: true, scratch: true, entryName: "map-values.js",
  executableName: process.platform === "win32" ? "map_values.exe" : "map_values",
});
