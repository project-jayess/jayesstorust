import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { stageRegistryProbe } from "../registry-source/stage.js";
import { buildConsumer } from "../standalone-compiler/build-consumer.js";

const temp = fileURLToPath(new URL("../../temp/", import.meta.url));
mkdirSync(temp, { recursive: true });
const work = mkdtempSync(join(temp, "standalone-registry-fetch-"));
const { executablePath: compiler } = await buildConsumer(work);
const { entry, cargoHome } = stageRegistryProbe(work);
const env = { ...process.env, CARGO_HOME: cargoHome };

function run(program, args, status) {
  const result = spawnSync(program, args, { encoding: "utf8", env, timeout: 120000 });
  assert.ifError(result.error);
  assert.equal(result.status, status, result.stderr);
  return result;
}

const source = join(work, "source");
assert.match(run(compiler, [entry, source], 1).stderr, /needs an exact version/u);
assert.equal(existsSync(source), false);
const executable = run(compiler, [entry, "", join(work, "build")], 0).stdout.trim();
assert.equal(run(executable, [], 42).stdout.trim(), "42");
const suffix = process.platform === "win32" ? ".exe" : "";
const saved = fileURLToPath(new URL(`dist/standalone_registry_uncached${suffix}`, import.meta.url));
mkdirSync(dirname(saved), { recursive: true });
copyFileSync(executable, saved);
console.log(`Executable at ${saved} (printed 42 and exited with status 42).`);
