import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { buildStandaloneProbe, runStandalone } from "./helpers/standalone.js";

test("standalone callable values preserve captures, identity, and argument order", { skip: !cargoAvailable }, async (t) => {
  const { output, write } = fixture(t, "");
  const root = dirname(output);
  const { executablePath: compiler } = await buildConsumer(root);
  const entry = fileURLToPath(new URL("../custom-test/standalone-callables/src/main.js", import.meta.url));
  const program = buildStandaloneProbe(compiler, entry, join(root, "rust-only"), output);
  assert.equal(runStandalone(program, [], 42), "42");

  const rejected = join(root, "rejected");
  const arity = write("arity.js", "function one(value) { return value; } function main() { const pair = [1, 2]; return one(...pair); }");
  assert.match(runStandalone(compiler, [arity, rejected], 1), /Unsupported number of arguments to 'one'/u);
  assert.equal(existsSync(rejected), false);

  const cycle = write("cycle.js", "function main() { const record = { read: null }; record.read = () => record; return 0; }");
  const cyclic = buildStandaloneProbe(compiler, cycle, join(root, "cycle-rust"), join(root, "cycle-build"));
  assert.match(runStandalone(cyclic, [], 1), /Cyclic container storage/u);
});
