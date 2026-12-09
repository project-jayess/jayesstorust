import { runProbe } from "../run-probe.js";

await runProbe(import.meta.url, 42, {
  project: true, scratch: true, entryName: "desktop.js", args: ["--smoke"],
  executableName: process.platform === "win32" ? "scene_desktop.exe" : "scene_desktop",
});
