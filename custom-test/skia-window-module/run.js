import { copyFileSync, mkdirSync, mkdtempSync } from "node:fs";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import { compileFile } from "jayesstorust";
import { runProbe } from "../run-probe.js";

const local = (path) => fileURLToPath(new URL(path, import.meta.url));
await runProbe(import.meta.url, 42, {
  project: true, entryName: "smoke.js", executableName: process.platform === "win32" ? "window_smoke.exe" : "window_smoke",
});
const output = mkdtempSync(join(local("./rust/"), "interactive-"));
const result = await compileFile(local("./src/main.js"), output);
const dist = local("./dist/");
mkdirSync(dist, { recursive: true });
const executable = join(dist, basename(result.executablePath));
copyFileSync(result.executablePath, executable);
console.log(`Interactive Skia window at ${executable}`);
