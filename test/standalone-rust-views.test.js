import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { buildConsumer } from "../custom-test/standalone-compiler/build-consumer.js";
import { cargoAvailable, fixture } from "./helpers/fixture.js";
import { buildStandaloneProbe, runStandalone } from "./helpers/standalone.js";

test("standalone Rust views keep temporary collections alive through result copying", { skip: !cargoAvailable }, async (t) => {
  const { output, write } = fixture(t, "");
  const work = dirname(output);
  const { executablePath: compiler } = await buildConsumer(work);
  const project = new URL("../custom-test/standalone-rust-views/", import.meta.url);
  const entry = fileURLToPath(new URL("src/main.js", project));
  const binary = buildStandaloneProbe(compiler, entry, join(work, "source-only"), output);
  assert.equal(runStandalone(binary, [], 42), "42");

  const cargo = fileURLToPath(new URL("Cargo.toml", project));
  const rejected = join(work, "rejected");
  const invalid = write("static.js", 'import { needs_static } from "rust:views"; function main() { return needs_static([42]); }');
  assert.match(runStandalone(compiler, [invalid, rejected, "", "", cargo], 1), /Unsupported Rust parameter type '&'static \[i16\]'/u);
  assert.equal(existsSync(rejected), false);
});
