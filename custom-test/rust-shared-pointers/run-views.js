import { runProbe } from "../run-probe.js";

await runProbe(import.meta.url, 42, {
  project: true, scratch: true, entryName: "views.js",
  executableName: process.platform === "win32" ? "pointer-views.exe" : "pointer-views",
});
