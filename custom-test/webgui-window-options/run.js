import { runProbe } from "../run-probe.js";

const executableName = process.platform === "win32" ? "webgui-window-options.exe" : "webgui-window-options";
await runProbe(import.meta.url, 0, { project: true, scratch: true, executableName });
