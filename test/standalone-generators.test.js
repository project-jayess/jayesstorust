import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { buildStandaloneProbe, runStandalone } from "./helpers/standalone.js";

test("standalone generators preserve cursor, cleanup, input, and suspended ownership", { skip: !cargoAvailable }, async (t) => {
  const { output, write } = fixture(t, "");
  const work = dirname(output);
  const { executablePath: compiler } = await buildConsumer(work);
  for (const probe of ["generators", "async-generators", "generator-storage", "generator-control"]) {
    const entry = fileURLToPath(new URL(`../custom-test/standalone-${probe}/src/main.js`, import.meta.url));
    const binary = buildStandaloneProbe(compiler, entry, join(work, probe + "-rust"), join(work, probe + "-native"));
    assert.equal(runStandalone(binary, [], 42), "42");
  }

  const failed = join(work, "rejected");
  for (const [source, diagnostic] of [
    ["function main() { yield 42; }", /yield requires a generator body/u],
    ["function* main() { yield 42; }", /main cannot be a generator/u],
    ["async function* values() { yield 1; } function main() { for (const item of values()) {} }",
      /Async iteration requires 'for await'/u],
    ["function* values() { outer: { continue outer; } }", /Continue label 'outer' must target a loop/u],
    ["function* values() { outer: while (true) { outer: { yield 42; } } }", /Duplicate label 'outer'/u],
  ]) {
    assert.match(runStandalone(compiler, [write("bad-generator.js", source), failed], 1), diagnostic);
    assert.equal(existsSync(failed), false);
  }
});
