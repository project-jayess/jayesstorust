import { runProbe } from "../run-probe.js";

await runProbe(import.meta.url, 42, {
  project: true, scratch: true, entryName: "desktop.js", executableName: "gpu_commands_desktop.exe",
});
