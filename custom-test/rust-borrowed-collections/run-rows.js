import { runProbe } from "../run-probe.js";

await runProbe(import.meta.url, 42, {
  project: true, scratch: true, entryName: "rows.js",
  executableName: process.platform === "win32" ? "borrowed_rows.exe" : "borrowed_rows",
});
