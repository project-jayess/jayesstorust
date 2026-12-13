import { runProbe } from "../run-probe.js";

const suffix = process.platform === "win32" ? ".exe" : "";
await runProbe(import.meta.url, 42, { project: true, scratch: true, executableName: "calendar_date" + suffix });
