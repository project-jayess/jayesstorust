import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const probes = [
  ["window-render-queue/run.js"],
  ["dialog/run.js"],
  ["webview/run.js"],
  ["application-icon/launch.js"],
  ["standalone-compiler/run.js", "--packed", "--self-host"],
];
for (const [probe, ...args] of probes) {
  const filename = fileURLToPath(new URL(`../${probe}`, import.meta.url));
  const result = spawnSync(process.execPath, [filename, ...args], { stdio: "inherit", timeout: 20 * 60 * 1000 });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${probe} exited with status ${result.status}`);
}
