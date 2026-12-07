import { deepStrictEqual, strictEqual } from "node:assert";
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { runProbe } from "../run-probe.js";

const dist = fileURLToPath(new URL("./dist/", import.meta.url));
mkdirSync(dist, { recursive: true });
await runProbe(import.meta.url, 42, { project: true, cwd: dist });
const png = join(dist, "canvas.png");
const first = readFileSync(png);
strictEqual(first.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
strictEqual(first.readUInt32BE(16), 320);
strictEqual(first.readUInt32BE(20), 180);

const executable = join(dist, process.platform === "win32" ? "jayess_program.exe" : "jayess_program");
const run = spawnSync(executable, { cwd: dist, stdio: "inherit" });
if (run.error) throw run.error;
strictEqual(run.status, 42);
deepStrictEqual(readFileSync(png), first);
console.log(`Verified deterministic Skia output at ${png}`);
