import { runProbe } from "../run-probe.js";

await runProbe(import.meta.url, 42, {
  project: true, scratch: true, entryName: "collections.js",
  executableName: process.platform === "win32" ? "collection-iterators.exe" : "collection-iterators",
});
