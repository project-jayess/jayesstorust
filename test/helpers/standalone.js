import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export function runStandalone(executable, args, status, env, cwd) {
  const result = spawnSync(executable, args, { encoding: "utf8", timeout: 120000, env, cwd });
  assert.ifError(result.error);
  assert.equal(result.status, status, result.stderr);
  return (status === 1 ? result.stderr : result.stdout).trim();
}

export function buildStandaloneProbe(compiler, entry, sourceOnly, output) {
  const [rust, program] = runStandalone(compiler, [entry, sourceOnly, output], 0).split(/\r?\n/u);
  assert.equal(existsSync(join(sourceOnly, "target")), false);
  assert.deepEqual(readFileSync(rust), readFileSync(join(output, "src", "main.rs")));
  assert.deepEqual(readFileSync(join(sourceOnly, "Cargo.toml")), readFileSync(join(output, "Cargo.toml")));
  return program;
}
