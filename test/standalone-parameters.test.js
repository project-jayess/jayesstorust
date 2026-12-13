import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { buildStandaloneProbe, runStandalone } from "./helpers/standalone.js";

test("standalone functions and arrows bind parameter patterns in source order", { skip: !cargoAvailable }, async (t) => {
  const { output, write } = fixture(t, "");
  const work = dirname(output);
  const { executablePath: compiler } = await buildConsumer(work);
  const entry = fileURLToPath(new URL("../custom-test/standalone-parameters/src/main.js", import.meta.url));
  const binary = buildStandaloneProbe(compiler, entry, join(work, "source-only"), output);
  assert.equal(runStandalone(binary, [], 42), "42");

  const rejected = join(work, "rejected");
  for (const [code, diagnostic] of [
    ["function first([value]) { return value; } function main() { return first({ value: 42 }); }",
      /Call argument requires array values, got record/u],
    ["function broken({ value } = []) { return value; } function main() { return broken(); }",
      /Destructured parameter default requires record values, got array/u],
  ]) {
    const invalid = write("invalid.js", code);
    assert.match(runStandalone(compiler, [invalid, rejected], 1), diagnostic);
    assert.equal(existsSync(rejected), false);
  }
});
