import assert from "node:assert/strict";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { buildStandaloneProbe, runStandalone } from "./helpers/standalone.js";

test("standalone array callbacks snapshot source slots and preserve immutable sequences", { skip: !cargoAvailable }, async (t) => {
  const { output, write } = fixture(t, "");
  const root = dirname(output);
  const { executablePath: compiler } = await buildConsumer(root);
  const entry = fileURLToPath(new URL("../custom-test/standalone-array-callbacks/src/main.js", import.meta.url));
  const program = buildStandaloneProbe(compiler, entry, join(root, "rust-only"), output);
  assert.equal(runStandalone(program, [], 42), "42");

  const writeSequence = write("sequence.js", `
    import { map } from "jayess:array";
    function main() { const mapped = map([42], value => value); mapped[0] = 0; return 0; }
  `);
  const mutation = buildStandaloneProbe(compiler, writeSequence, join(root, "sequence-rust"), join(root, "sequence-build"));
  assert.match(runStandalone(mutation, [], 1), /Immutable sequence elements are read-only/u);

  const reduce = write("reduce.js", `
    import { reduce } from "jayess:array";
    function main() { reduce([1], (total, value) => true, 0); return 0; }
  `);
  const badAccumulator = buildStandaloneProbe(compiler, reduce, join(root, "reduce-rust"), join(root, "reduce-build"));
  assert.match(runStandalone(badAccumulator, [], 1), /changed the accumulator kind/u);
});
