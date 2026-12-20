import { runProbe } from "../run-probe.js";

const executableName = process.platform === "win32" ? "partial-classes.exe" : "partial-classes";
await runProbe(import.meta.url, 0, { project: true, scratch: true, executableName });
