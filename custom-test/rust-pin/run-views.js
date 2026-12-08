import { runProbe } from "../run-probe.js";

await runProbe(import.meta.url, 42, {
  entryName: "views.js",
  executableName: process.platform === "win32" ? "pin-views.exe" : "pin-views",
  project: true,
  scratch: true,
});
