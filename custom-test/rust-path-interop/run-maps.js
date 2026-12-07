import { runProbe } from "../run-probe.js";

await runProbe(import.meta.url, 42, {
  project: true, scratch: true, entryName: "maps.js",
  executableName: process.platform === "win32" ? "path_maps.exe" : "path_maps",
});
