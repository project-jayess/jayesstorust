import { runProbe } from "../run-probe.js";

await runProbe(import.meta.url, 42, { project: true, scratch: true });
await runProbe(import.meta.url, 42, {
  project: true, scratch: true, entryName: "sequences.js",
  executableName: process.platform === "win32" ? "cow-sequences.exe" : "cow-sequences",
});
await runProbe(import.meta.url, 42, {
  project: true, scratch: true, entryName: "slices.js",
  executableName: process.platform === "win32" ? "cow-slices.exe" : "cow-slices",
});
