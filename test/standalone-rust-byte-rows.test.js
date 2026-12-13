import assert from "node:assert/strict";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { buildStandaloneProbe, runStandalone } from "./helpers/standalone.js";

test("standalone Rust collections keep each byte borrow alive through the native call", { skip: !cargoAvailable }, async (t) => {
  const { output } = fixture(t, "");
  const work = dirname(output);
  const { executablePath: compiler } = await buildConsumer(work);
  const entry = fileURLToPath(new URL("../custom-test/standalone-rust-byte-rows/src/main.js", import.meta.url));
  const binary = buildStandaloneProbe(compiler, entry, join(work, "source-only"), output);
  assert.equal(runStandalone(binary, [], 42), "42");
});
