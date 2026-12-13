import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { buildStandaloneProbe, runStandalone } from "./helpers/standalone.js";

test("standalone templates preserve source order, nesting, and escapes", { skip: !cargoAvailable }, async (t) => {
  const { output, write } = fixture(t, "");
  const root = dirname(output);
  const { executablePath: compiler } = await buildConsumer(root);
  const entry = fileURLToPath(new URL("../custom-test/template-literals/src/main.js", import.meta.url));
  const program = buildStandaloneProbe(compiler, entry, join(root, "rust-only"), output);
  assert.equal(runStandalone(program, [], 42), "answer: 42");

  const rejected = join(root, "rejected");
  const cases = [
    ['`incomplete', /Unterminated template literal/u],
    ['`${}`', /requires an expression/u],
    ['`${42, 0}`', /after template interpolation/u],
    ['`${[42]}`', /requires a string, number, boolean, or null/u],
    ['tag`=>`', /Tagged template literals are unsupported/u],
    ['`\\ud83d`', /unpaired UTF-16 surrogate/u],
  ];
  for (const [expression, diagnostic] of cases) {
    const invalid = write("invalid.js", "function tag() { return 1; } function main() { return " + expression + "; }");
    assert.match(runStandalone(compiler, [invalid, rejected], 1), diagnostic);
    assert.equal(existsSync(rejected), false);
  }
});
