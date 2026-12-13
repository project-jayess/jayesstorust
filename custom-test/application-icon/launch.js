import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { setTimeout } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { compileFile } from "../../src/index.js";

const temp = fileURLToPath(new URL("../../temp/", import.meta.url));
mkdirSync(temp, { recursive: true });
const work = mkdtempSync(join(temp, "desktop launch %= "));
cpSync(new URL("package.json", import.meta.url), join(work, "package.json"));
cpSync(new URL("assets/", import.meta.url), join(work, "assets"), { recursive: true });
const entry = join(work, "main.js");
const marker = join(work, "launched.txt");
writeFileSync(entry, `import { writeNewTextSync } from "jayess:fs";
function main() {
  writeNewTextSync(${JSON.stringify(marker)}, "launched");
  return 0;
}
`);
const result = await compileFile(entry, join(work, "output"));

function launch({ bundlePath, desktopPath, executablePath }) {
  if (process.platform === "darwin" && bundlePath) return ["open", ["-n", "-W", bundlePath], bundlePath];
  if (process.platform === "linux" && desktopPath) return ["gio", ["launch", desktopPath], desktopPath];
  if (process.platform === "win32") return [executablePath, [], executablePath];
  throw new Error(`Native desktop artifact unavailable for ${process.platform}`);
}

const [command, args, artifact] = launch(result);
const run = spawnSync(command, args, { encoding: "utf8", timeout: 30000 });
if (run.error) throw run.error;
if (run.status !== 0) throw new Error(run.stderr.trim() || `Launch exited with status ${run.status}`);
const deadline = performance.now() + 10000;
while (performance.now() < deadline) {
  if (existsSync(marker) && readFileSync(marker, "utf8") === "launched") break;
  await setTimeout(50);
}
if (!existsSync(marker) || readFileSync(marker, "utf8") !== "launched") {
  throw new Error(`The launched application did not write ${marker}`);
}
console.log(`Verified native launch of ${artifact}`);
