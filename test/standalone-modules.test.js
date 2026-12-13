import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";

const example = fileURLToPath(new URL("../custom-test/standalone-modules/src/main.js", import.meta.url));

test("standalone module targets retain live state, ordered initialization, and export identity", { skip: !cargoAvailable }, async (t) => {
  const { output, write } = fixture(t, "");
  const root = dirname(output);
  const { executablePath: compiler } = await buildConsumer(root);
  function run(program, args, expected = 0) {
    const result = spawnSync(program, args, { encoding: "utf8", timeout: 120000 });
    assert.ifError(result.error);
    assert.equal(result.status, expected, result.stderr);
    return (expected === 1 ? result.stderr : result.stdout).trim();
  }

  const [rust, program] = run(compiler, [example, join(root, "rust-only"), output]).split(/\r?\n/u);
  assert.deepEqual(readFileSync(rust), readFileSync(join(output, "src", "main.rs")));
  assert.equal(existsSync(join(root, "rust-only", "target")), false);
  assert.equal(run(program, [], 42), "42");

  const a = write("a.js", "export var score = 1;");
  write("b.js", "export const score = 2;");
  write("star.js", 'export * from "./a.js"; export * from "./b.js";');
  const ambiguous = write("ambiguous.js", 'import { score } from "./star.js"; function main() { return score; }');
  const rejected = join(root, "rejected");
  assert.match(run(compiler, [ambiguous, rejected], 1), /ambiguous\.js:1:\d+: Ambiguous export 'score'/u);
  const duplicate = write("duplicate.js", 'export { score } from "./a.js"; export { score } from "./b.js";');
  assert.match(run(compiler, [duplicate, rejected], 1), /Duplicate export 'score'/u);
  const readOnly = write("readonly.js", 'import { score } from "./a.js"; function main() { score = 42; }');
  assert.match(run(compiler, [readOnly, rejected], 1), /mutable assignment target/u);
  write("back.js", 'import "./a.js";');
  write("a.js", 'export * from "./back.js";');
  assert.match(run(compiler, [a, rejected], 1), /Circular import of '.\/a\.js'/u);
  const arity = write("arity.js", "function run(value) { return value; } function main() { return run(); }");
  assert.match(run(compiler, [arity, rejected], 1), /Unsupported number of arguments to 'run'/u);
  const operand = write("operand.js", "function main() { const enabled = true; return enabled + 41; }");
  assert.match(run(compiler, [operand, rejected], 1), /requires number values, got boolean/u);
  assert.equal(existsSync(rejected), false);
});
