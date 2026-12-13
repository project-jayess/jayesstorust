import assert from "node:assert/strict";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { buildStandaloneProbe, runStandalone } from "./helpers/standalone.js";

test("standalone discovers owned Rust ranges and converts values one pull at a time", { skip: !cargoAvailable }, async (t) => {
  const { output } = fixture(t, "");
  const work = dirname(output);
  const { executablePath: compiler } = await buildConsumer(work);
  const source = new URL("../custom-test/rust-iterator-handles/src/ranges.js", import.meta.url);
  const binary = buildStandaloneProbe(compiler, fileURLToPath(source), join(work, "source-only"), output);
  assert.equal(runStandalone(binary, [], 42), "42");
});
