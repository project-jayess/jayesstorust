import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { buildStandaloneProbe, runStandalone } from "./helpers/standalone.js";

test("standalone switches match lazy labels and replay protected transfers", { skip: !cargoAvailable }, async (t) => {
  const { output, write } = fixture(t, "");
  const root = dirname(output);
  const { executablePath: compiler } = await buildConsumer(root);
  const entry = fileURLToPath(new URL("../custom-test/standalone-switch/src/main.js", import.meta.url));
  const program = buildStandaloneProbe(compiler, entry, join(root, "rust-only"), output);
  assert.equal(runStandalone(program, [], 42), "42");

  const rejected = join(root, "rejected");
  const continueWithoutLoop = write("invalid.js", "function main() { switch (1) { case 1: continue; } }");
  assert.match(runStandalone(compiler, [continueWithoutLoop, rejected], 1), /requires an enclosing loop/u);
  assert.equal(existsSync(rejected), false);
  const duplicateDefault = write("duplicate.js", "function main() { switch (1) { default: break; default: break; } }");
  assert.match(runStandalone(compiler, [duplicateDefault, rejected], 1), /Duplicate default arm/u);
  assert.equal(existsSync(rejected), false);
});
