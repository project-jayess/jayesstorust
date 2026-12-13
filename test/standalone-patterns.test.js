import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

test("standalone local patterns bind nested defaults and owned rest after evaluating the source once", {
  skip: !cargoAvailable,
}, async (t) => {
  const { output, write } = fixture(t, "");
  const root = dirname(output);
  const { executablePath: compiler } = await buildConsumer(root);
  const sample = fileURLToPath(new URL("../custom-test/standalone-patterns/src/main.js", import.meta.url));
  function run(executable, args, status) {
    const result = spawnSync(executable, args, { encoding: "utf8", timeout: 120000 });
    assert.ifError(result.error);
    assert.equal(result.status, status, result.stderr);
    return (status === 1 ? result.stderr : result.stdout).trim();
  }

  const rustOnly = join(root, "rust-only");
  const [rust, program] = run(compiler, [sample, rustOnly, output], 0).split(/\r?\n/u);
  assert.equal(existsSync(join(rustOnly, "target")), false);
  assert.deepEqual(readFileSync(rust), readFileSync(join(output, "src", "main.rs")));
  assert.equal(run(program, [], 42), "42");

  const invalid = write("invalid.js", "function main() { const [...rest, trailing] = [1, 2]; return 0; }");
  const rejected = join(root, "rejected");
  assert.match(run(compiler, [invalid, rejected], 1), /Expected '\]'/u);
  assert.equal(existsSync(rejected), false);
});
