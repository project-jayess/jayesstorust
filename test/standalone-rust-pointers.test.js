import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { buildStandaloneProbe, runStandalone } from "./helpers/standalone.js";

test("standalone Rust imports copy owned and pinned pointer contents", { skip: !cargoAvailable }, async (t) => {
  const { output, write } = fixture(t, "");
  const work = dirname(output);
  const { executablePath: compiler } = await buildConsumer(work);
  const project = new URL("../custom-test/standalone-rust-pointers/", import.meta.url);
  const entry = fileURLToPath(new URL("src/main.js", project));
  const binary = buildStandaloneProbe(compiler, entry, join(work, "source-only"), output);
  assert.equal(runStandalone(binary, [], 42), "42");

  const cargo = fileURLToPath(new URL("Cargo.toml", project));
  const rejected = join(work, "rejected");
  const borrow = write("borrow.js", 'import { by_reference } from "rust:pointers"; function main() { return by_reference(42); }');
  assert.match(runStandalone(compiler, [borrow, rejected, "", "", cargo], 1), /unsupported Rust parameter type/u);
  assert.equal(existsSync(rejected), false);
  const presence = write("presence.js", 'import { nested_presence } from "rust:pointers"; function main() { return nested_presence(null); }');
  assert.match(runStandalone(compiler, [presence, rejected, "", "", cargo], 1), /Unsupported Rust parameter type 'Option<Box<Option<i16>>>'/u);
  assert.equal(existsSync(rejected), false);
});
